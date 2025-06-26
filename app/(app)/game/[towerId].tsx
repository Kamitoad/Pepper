import React, {
  useMemo,
  useRef,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
    ImageBackground
} from 'react-native';
import Animated from 'react-native-reanimated';
import { FAB } from 'react-native-paper';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useFloorOps } from '../../../src/hooks/useFloorOps';
import BuyMenuModal from '../../../src/components/game/BuyMenuModal';


import { useAuth } from '../../../src/services/Auth';
import { useTowerData } from '../../../src/hooks/useTowerData';
import { useInventory } from '../../../src/hooks/useInventory';
import { useFurnitureOps } from '../../../src/hooks/useFurnitureOps';
import { useOccupiedGrid } from '../../../src/hooks/useOccupiedGrid';
import { useDragAndDrop } from '../../../src/hooks/useDragAndDrop';
import { PlacedItem } from '../../../src/models/DragAndDrop';

import BuildMenu from '../../../src/components/game/BuildMenu';
import { InventoryItemType } from '../../../src/models/BuildMenu';
import { Floor } from '../../../src/components/game/floor';
import {
  gameStyles,
  TOWER_WIDTH,
  FLOOR_HEIGHT,
  GROUND_HEIGHT,
} from '../../../src/styles/gameStyles';
import WallpaperPicker from "../../../src/components/game/WallpaperPicker";

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);
const OFFICE_BG = require('../../../src/assets/backgrounds/OfficeBackground.jpg');
const RESTAURANT_BG = require('../../../src/assets/backgrounds/RestaurantBackground.jpg');


export default function TowerScreen() {
  const router = useRouter();
  const { towerId, currencyId } = useLocalSearchParams<{
    towerId: string;
    currencyId: string;
  }>();
  const { session } = useAuth();
  const userId = session?.user.id; // current authenticated user ID
  const [inventoryLoaded, setInventoryLoaded] = useState(false);


  // Fetch tower data, floors, and provide a refetch function
  const {
    tower,
    floors,
    loading: towerLoading,
    error: towerError,
    refetch, // to reload tower/floor data
  } = useTowerData(towerId, userId);

  // Reverse floors so highest level renders on top
  const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

  // Hook for buying a new floor, with loading & error state
  const {
    addFloor,
    loading: floorBuyLoading,
    error: floorBuyError,
  } = useFloorOps(userId, towerId, tower?.type, refetch);

  // Determine which furniture types belong to this tower
  const allowedType = tower?.type.replace('Tower', 'Floor');

  // Fetch user inventory filtered by allowed furniture type
  const {
    inventory,
    setInventory,
    loading: invLoading,
    error: invError,
    refetch: refetchInventory,
  } = useInventory(userId, allowedType);

  useEffect(() => {
    if (!invLoading && !inventoryLoaded) {
      setInventoryLoaded(true);
    }
  }, [invLoading, inventoryLoaded]);


  // Hooks for placing, moving, and removing furniture
  const {
    placeFromInventory,
    moveExisting,
    removeToInventory,
    placedItems,
    setPlacedItems,
  } = useFurnitureOps(userId);

  // Track individual item loading states (by ID)
  const [loadingItems, setLoadingItems] = useState<string[]>([]);

  // Build the occupied grid for collision detection
  const occupiedGrid = useOccupiedGrid(displayedFloors, placedItems);

  // Toggle between build and view mode
  const [buildMode, setBuildMode] = useState(false);

  // Refs for measuring layout and scrolling
  const towerRef = useRef<View>(null);
  const buildMenuRef = useRef<View>(null);

  // On initial load (when tower & inventory finish loading), populate placedItems from DB
  useEffect(() => {
    if (!towerLoading && !invLoading) {
      const initial = floors.flatMap(fl =>
        fl.user_furniture.map(u => ({
          id: u.id,
          floorId: fl.id,
          furniture_id: u.templateid,
          pos_x: u.pos_x,
          pos_y: u.pos_y,
          furniture_templates: u.furniture_templates,
        })),
      );
      // @ts-ignore
      setPlacedItems(initial);
    }
  }, [towerLoading, invLoading, floors]);

  useFocusEffect(
    useCallback(() => {
      if (userId && allowedType) {
        refetchInventory();
        refetch();
      }
    }, [userId, allowedType, refetchInventory]),
  );

  // Handler for dropping an item into the grid
  const handlePlace = async (
    item: InventoryItemType | PlacedItem,
    floorIdx: number,
    cellX: number,
    cellY: number,
  ) => {
    setLoadingItems(ids => [...ids, item.id]); // mark item as loading
    try {
      const floorId = displayedFloors[floorIdx].id;
      if ('floorId' in item) {
        // moving an existing placed item
        await moveExisting(item, floorId, cellX, cellY);
      } else {
        // placing a new item from inventory
        await placeFromInventory(item, floorId, cellX, cellY);
        // remove from local inventory once placed
        setInventory(inv => inv.filter(i => i.id !== item.id));
      }
    } finally {
      // clear loading state
      setLoadingItems(ids => ids.filter(x => x !== item.id));
    }
  };

  // Handler for returning a placed item back to inventory
  const handleReturn = async (item: PlacedItem) => {
    setLoadingItems(ids => [...ids, item.id]);
    try {
      // remove from tower & get new inventory record
      const newInv = await removeToInventory(item);
      // add back to local inventory
      // @ts-ignore
      setInventory(inv => [newInv, ...inv.filter(i => i.id !== item.id)]);
    } finally {
      setLoadingItems(ids => ids.filter(x => x !== item.id));
    }
  };

  // Setup drag-and-drop gestures for items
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
    handlePlace,
    handleReturn,
  );

  // Track tower view position for drag overlay calculations
  useEffect(() => {
    towerRef.current?.measureInWindow((x, y, w, h) => {
      towerLayout.value = { x, y, width: w, height: h };
    });
  }, [towerLayout]);

  const [nextLevel, setNextLevel]       = useState<number>(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [buyModalVisible, setBuyModalVisible] = useState(false);







  if (towerLoading || (!inventoryLoaded && invLoading)) {
    // → nur blocken, solange tower noch lädt oder das Inventory noch nie geladen wurde
    return (
        <View style={gameStyles.center}>
          <ActivityIndicator size="large" />
          <Text>Loading data…</Text>
        </View>
    );
  }

  const bgSource = tower?.type === 'todoTower' ? RESTAURANT_BG : OFFICE_BG;


  if (towerError || !tower) {
    return (
      <View style={gameStyles.center}>
        <Text style={gameStyles.error}>Tower not found.</Text>
        <FAB icon="arrow-left" onPress={() => router.back()} />
      </View>
    );
  }
  if (invError) {
    return (
      <View style={gameStyles.center}>
        <Text style={gameStyles.error}>{invError}</Text>
      </View>
    );
  }

  // @ts-ignore
  // @ts-ignore
  return (
    <ImageBackground
    source={bgSource}
    style={styles.background}
    imageStyle={{resizeMode: 'cover'}}>

      <View style={[styles.overlay, buildMode && styles.buildBorder]}>
        <BuyMenuModal
            visible={buyModalVisible}
            towerType={tower.type!}
            currencyId={Number(currencyId)}
            onClose={() => setBuyModalVisible(false)}
            onBuySuccess={() => {
              refetchInventory();
            }}
        />
        <WallpaperPicker
                 visible={modalVisible}
                towerType={tower?.type!}
                onCancel={() => setModalVisible(false)}
                onSelect={async wallKey => {
                  try {
                       setModalVisible(false);
                       await addFloor(nextLevel, wallKey);
                     } catch (e) {
                       alert((e as Error).message);
                     }
                 }}
               />


      {/* Scrollable tower area */}
      <AnimatedScrollView
        style={gameStyles.scroll}
        contentContainerStyle={gameStyles.contentContainer}
        showsVerticalScrollIndicator={false}
        onScroll={() => {
          // update tower layout on scroll for hit testing
          towerRef.current?.measureInWindow((x, y, w, h) => {
            towerLayout.value = { x, y, width: w, height: h };
          });
        }}
        scrollEventThrottle={16}
      >
        {/* FAB to add a new floor above the highest one */}
        <View style={styles.newFloorWrapper}>
          <FAB
            icon="plus"
            style={styles.newFloorFab}
            loading={floorBuyLoading}
            onPress={async () => {
              try {
                // determine next level number
                const top = floors[floors.length - 1]?.level ?? 0;
                setNextLevel(top + 1);
                setModalVisible(true);
              } catch (e: any) {
                alert(e.message);
              }
            }}
          />
        </View>

        {/* Main tower container */}
        <View
          ref={towerRef}
          onLayout={() =>
            towerRef.current?.measureInWindow((x, y, w, h) => {
              towerLayout.value = { x, y, width: w, height: h };
            })
          }
          style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}
        >
          {/* Render each floor */}
          {displayedFloors.map((fl, idx) => (
            <Floor
              key={fl.id}
              floor={fl}
              width={TOWER_WIDTH}
              height={FLOOR_HEIGHT}
              buildMode={buildMode}
              placedItems={placedItems.filter(pi => pi.floorId === fl.id)}
              hoverPos={hoverPos?.floorIdx === idx ? hoverPos : null}
              hoverSize={
                draggingItem
                  ? {
                      w: draggingItem.furniture_templates.width,
                      h: draggingItem.furniture_templates.height,
                    }
                  : null
              }
              // @ts-ignore
              loadingItemIds={loadingItems}
              onCreateGesture={createGestureForItem}
              onPlaceGesture={createGestureForPlaced}
            />
          ))}

          {/* Ground section at the bottom */}
          <View
            style={[
              gameStyles.ground,
              { width: TOWER_WIDTH + 20, height: GROUND_HEIGHT },
            ]}
          >
            <Text style={gameStyles.groundText}>🌍 Ground</Text>
          </View>
        </View>
      </AnimatedScrollView>

      {/* Toggle build mode FAB */}
      <FAB
        icon={buildMode ? 'eye-outline' : 'hammer'}
        style={styles.buildFab}
        onPress={() => setBuildMode(b => !b)}
      />

      {/* Button to open buy menu */}
        <FAB
            icon="plus"
            style={styles.addFab}
                 onPress={() => {
                   // ersetze Navigation durch Modal-Öffnen
                       setBuyModalVisible(true);
                 }}
        />

      {/* Build menu (inventory) */}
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

      {/* Preview of dragging item */}
      {draggingItem && (
        <Animated.View style={dragStyle}>
          <View style={styles.preview}>
            <Text>{draggingItem.furniture_templates.name}</Text>
          </View>
        </Animated.View>
      )}
    </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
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
  newFloorWrapper: {
    width: TOWER_WIDTH,
    height: FLOOR_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newFloorFab: {
    backgroundColor: '#4caf50', // green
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
