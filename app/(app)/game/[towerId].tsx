
// src/screens/game/[towerId]/TowerScreen.tsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { FAB } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';

import { useAuth} from "../../../src/services/Auth";
import { useTowerData} from "../../../src/hooks/useTowerData";
import { useInventory} from "../../../src/hooks/useInventory";
import { useFurnitureOps} from "../../../src/hooks/useFurnitureOps";
import { useOccupiedGrid} from "../../../src/hooks/useOccupiedGrid";
import { useDragAndDrop, PlacedItem } from '../../../src/hooks/useDragAndDrop';

import BuildMenu, {InventoryItemType} from "../../../src/components/game/BuildMenu";
import {Floor} from "../../../src/components/game/floor";
import CurrencyDisplay from "../../../src/components/CurrencyDisplay";
import { gameStyles, TOWER_WIDTH, FLOOR_HEIGHT, GROUND_HEIGHT } from '../../../src/styles/gameStyles';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

type HoverState = { floorIdx: number; cellX: number; cellY: number; valid: boolean } | null;

export default function TowerScreen() {
  const router = useRouter();
  const { towerId, currencyId } = useLocalSearchParams<{ towerId: string; currencyId: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;

  // Tower-Daten
  const {
    tower,
    floors,
    loading: towerLoading,
    error: towerError,
  } = useTowerData(towerId, userId);
  const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

  // Inventory
  const {
    inventory,
    setInventory,
    loading: invLoading,
    error: invError,
  } = useInventory(userId);

  // Furniture Operations (Queue & Sync)
  const {
    placedItems,
    addPlaced,
    removePlaced,
    enqueuePlace,
    enqueueRemove,
    enqueueInventoryRemove,
    syncPending,
    syncing,
    syncError,
  } = useFurnitureOps(userId);

  // Occupied Grid for collision checks
  const occupiedGrid = useOccupiedGrid(displayedFloors, placedItems);

  // Build-Mode
  const [buildMode, setBuildMode] = useState(false);
  const onToggleBuildMode = async () => {
    if (buildMode) {
      await syncPending();
    }
    setBuildMode(b => !b);
  };

  // Temp ID counter
  const [nextTempId, setNextTempId] = useState(1);

  // Refs for layout measurements
  const towerRef = useRef<View>(null);
  const buildMenuRef = useRef<View>(null);

  // Drag & Drop Hook
  const {
    draggingItem,
    hoverPos,
    overBuildMenu,
    dragStyle,
    createGestureForItem,
    createGestureForPlaced,
    towerLayout,
    buildMenuLayout,
  } = useDragAndDrop(
    displayedFloors.length,
    buildMode,
    occupiedGrid,
    (item: InventoryItemType | PlacedItem, floorIdx, cellX, cellY) => {
      // onPlace
      const inventoryId = item.id; // das ist die ID in deiner inventory-Tabelle
      const floorId = displayedFloors[floorIdx].id;
      const tempId = nextTempId;
      setNextTempId(id => id + 1);

      // Remove from inventory if new placement
      if ('floorId' in item) {
        removePlaced(item.id);
      } else {
        setInventory(prev => prev.filter(i => i.id !== item.id));
      }

      const newItem: PlacedItem = { ...item, floorId, pos_x: cellX, pos_y: cellY, id: item.id, tempId };
      addPlaced(newItem);
      enqueuePlace({ tempId, floorId, templateId: item.furniture_id, pos_x: cellX, pos_y: cellY, inventoryId });
      enqueueInventoryRemove(inventoryId);
    },
    (item: InventoryItemType | PlacedItem) => {
      // onReturnToInventory
      enqueueRemove(item.id);
      if ('floorId' in item) removePlaced(item.id);
      setInventory(prev => [
        { id: item.id, furniture_id: item.furniture_id, furniture_templates: item.furniture_templates },
        ...prev.filter(i => i.id !== item.id),
      ]);
    }
  );

  // Initial measurement
  useEffect(() => {
    towerRef.current?.measureInWindow((x, y, w, h) => {
      towerLayout.value = { x, y, width: w, height: h };
    });
  }, []);

  // Render loading / error states
  if (towerLoading || invLoading) {
    return (
      <View style={gameStyles.center}>
        <ActivityIndicator size="large" />
        <Text>Lade Daten…</Text>
      </View>
    );
  }
  if (towerError || !tower) {
    return (
      <View style={gameStyles.center}>
        <Text style={gameStyles.error}>Tower nicht gefunden.</Text>
        <FAB icon="arrow-left" onPress={() => router.back()} />
      </View>
    );
  }
  if (invError) {
    return (
      <View style={gameStyles.center}>
        <Text style={gameStyles.error}>Fehler: {invError}</Text>
      </View>
    );
  }

  return (
    <View style={[gameStyles.container, buildMode && styles.buildBorder]}>
      <View style={styles.topRow}>
        <CurrencyDisplay currencyId={Number(currencyId)} />
      </View>

      <AnimatedScrollView
        style={gameStyles.scroll}
        contentContainerStyle={gameStyles.contentContainer}
        showsVerticalScrollIndicator={false}
        onScroll={() => {
          towerRef.current?.measureInWindow((x, y, w, h) => {
            towerLayout.value = { x, y, width: w, height: h };
          });
        }}
        scrollEventThrottle={16}
      >
        <View
          ref={towerRef}
          onLayout={() => {
            towerRef.current?.measureInWindow((x, y, w, h) => {
              towerLayout.value = { x, y, width: w, height: h };
            });
          }}
          style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}
        >
          {displayedFloors.map((fl, idx) => (
            <Floor
              key={fl.id}
              floor={fl}
              width={TOWER_WIDTH}
              height={FLOOR_HEIGHT}
              buildMode={buildMode}
              placedItems={placedItems.filter(pi => pi.floorId === fl.id)}
              hoverPos={hoverPos?.floorIdx === idx ? hoverPos : null}
              hoverSize={draggingItem ? { w: draggingItem.furniture_templates.width, h: draggingItem.furniture_templates.height } : null}
              onCreateGesture={createGestureForItem}
              onPlaceGesture={createGestureForPlaced}
            />
          ))}
          <View style={[gameStyles.ground, { width: TOWER_WIDTH + 20, height: GROUND_HEIGHT }]}>
            <Text style={gameStyles.groundText}>🌍 Boden</Text>
          </View>
        </View>
      </AnimatedScrollView>

      <FAB icon={buildMode ? 'eye-outline' : 'hammer'} style={styles.buildFab} onPress={onToggleBuildMode} />
      <FAB icon="plus" style={styles.addFab} onPress={() => router.push({ pathname: '/game/buyMenu', params: { tower: JSON.stringify(tower) } })} />

      {buildMode && (
        <BuildMenu
          ref={buildMenuRef}
          items={inventory}
          onCreateGesture={createGestureForItem}
          returnZoneActive={overBuildMenu}
          onMenuLayout={() => {
            buildMenuRef.current?.measureInWindow((x, y, w, h) => {
              buildMenuLayout.value = { y, height: h };
            });
          }}
        />
      )}

      {draggingItem && (
        <Animated.View style={dragStyle}>
          <View style={styles.preview}>
            <Text>{draggingItem.furniture_templates.name}</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    position: 'absolute',
    top: 0,
    zIndex: 1,
  },
  buildBorder: {
    borderWidth: 4,
    borderColor: 'red',
  },
  buildFab: {
    position: 'absolute',
    right: '4%',
    bottom: '18%',
    zIndex: 3,
  },
  addFab: {
    position: 'absolute',
    right: '4%',
    bottom: '11%',
  },
  preview: {
    flex: 1,
    backgroundColor: 'rgba(255,0,0,0.2)',
    borderWidth: 1,
    borderColor: '#f00',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
