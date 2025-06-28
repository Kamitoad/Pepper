// src/app/(your-path)/TowerScreen.tsx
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
  ImageBackground,
  Dimensions,
} from 'react-native';
import Animated, {
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  withRepeat,
} from 'react-native-reanimated';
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
import WallpaperPicker from '../../../src/components/game/WallpaperPicker';
import { gameStyles, TOWER_WIDTH, FLOOR_HEIGHT } from '../../../src/styles/gameStyles';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import NewTaskButton from '../../../src/components/FormElements/NewTaskButton';
import GameHudButton from '../../../src/components/game/GameHudButton';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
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
  const userId = session?.user.id;
  const [inventoryLoaded, setInventoryLoaded] = useState(false);

  const {
    tower,
    floors,
    loading: towerLoading,
    error: towerError,
    refetch,
  } = useTowerData(towerId, userId);
  const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

  const { addFloor, loading: floorBuyLoading } = useFloorOps(
      userId,
      towerId,
      tower?.type,
      refetch
  );
  const allowedType = tower?.type.replace('Tower', 'Floor');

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

  const {
    placeFromInventory,
    moveExisting,
    removeToInventory,
    placedItems,
    setPlacedItems,
  } = useFurnitureOps(userId);

  const [loadingItems, setLoadingItems] = useState<string[]>([]);
  const occupiedGrid = useOccupiedGrid(displayedFloors, placedItems);
  const [buildMode, setBuildMode] = useState(false);

  const towerRef = useRef<View>(null);
  const buildMenuRef = useRef<View>(null);
  const boxRef = useRef<View>(null);

  // Shared value for blinking animation
  const blink = useSharedValue(1);

  // Initialize placed items when data loads
  useEffect(() => {
    if (!towerLoading && !invLoading) {
      const initial = floors.flatMap((fl) =>
          fl.user_furniture.map((u) => ({
            id: u.id,
            floorId: fl.id,
            furniture_id: u.templateid,
            pos_x: u.pos_x,
            pos_y: u.pos_y,
            furniture_templates: u.furniture_templates,
          }))
      );
      setPlacedItems(initial);
    }
  }, [towerLoading, invLoading, floors, setPlacedItems]);

  useFocusEffect(
      useCallback(() => {
        if (userId && allowedType) {
          refetchInventory();
          refetch();
        }
      }, [userId, allowedType, refetchInventory, refetch])
  );

  // Handlers for place and return
  const handlePlace = async (
      item: InventoryItemType | PlacedItem,
      floorIdx: number,
      cellX: number,
      cellY: number
  ) => {
    setLoadingItems((ids) => [...ids, item.id]);
    try {
      const floorId = displayedFloors[floorIdx].id;
      if ('floorId' in item) {
        await moveExisting(item, floorId, cellX, cellY);
      } else {
        await placeFromInventory(item, floorId, cellX, cellY);
        setInventory((inv) => inv.filter((i) => i.id !== item.id));
      }
    } finally {
      setLoadingItems((ids) => ids.filter((id) => id !== item.id));
    }
  };

  const handleReturn = async (item: PlacedItem) => {
    setLoadingItems((ids) => [...ids, item.id]);
    try {
      const newInv = await removeToInventory(item);
      setInventory((inv) => [newInv, ...inv.filter((i) => i.id !== item.id)]);
    } finally {
      setLoadingItems((ids) => ids.filter((id) => id !== item.id));
    }
  };

  // Drag and drop hook
  const {
    draggingItem,
    hoverPos,
    overReturnZone,
    boxLayout,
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
      handleReturn
  );

  // Measure tower container for drop math
  useEffect(() => {
    towerRef.current?.measureInWindow((x, y, w, h) => {
      towerLayout.value = { x, y, width: w, height: h };
    });
  }, [towerLayout]);

  // Measure return-zone box
  useEffect(() => {
    boxRef.current?.measureInWindow((x, y, w, h) => {
      runOnUI(() => {
        'worklet';
        boxLayout.value = { y, height: h };
      })();
    });
  }, [boxLayout]);

  // Blink animation for return zone
  useEffect(() => {
    runOnUI(() => {
      'worklet';
      if (
          buildMode &&
          draggingItem &&
          'floorId' in draggingItem &&
          overReturnZone
      ) {
        blink.value = withRepeat(
            withSequence(
                withTiming(0.3, { duration: 500 }),
                withTiming(1, { duration: 500 })
            ),
            -1,
            true
        );
      } else {
        blink.value = withTiming(1, { duration: 200 });
      }
    })();
  }, [buildMode, draggingItem, overReturnZone]);

  const blinkStyle = useAnimatedStyle(() => ({
    opacity: blink.value,
  }));

  // Determine if dragging a placed item
  const draggingPlaced = draggingItem && 'floorId' in draggingItem;

  // Floor-buy & modal state
  const [nextLevel, setNextLevel] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [buyModalVisible, setBuyModalVisible] = useState(false);

  // Loading / error UIs
  if (towerLoading || (!inventoryLoaded && invLoading)) {
    return (
        <View style={gameStyles.center}>
          <ActivityIndicator size="large" />
          <Text>Loading data…</Text>
        </View>
    );
  }

  const bgSource =
      tower?.type === 'todoTower' ? RESTAURANT_BG : OFFICE_BG;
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

  return (
      <ImageBackground
          source={bgSource}
          style={styles.background}
          imageStyle={{ resizeMode: 'cover' }}
      >
        <View style={[styles.overlay, buildMode && styles.buildBorder]}>
          <BuyMenuModal
              visible={buyModalVisible}
              towerType={tower.type!}
              currencyId={Number(currencyId)}
              onClose={() => setBuyModalVisible(false)}
              onBuySuccess={refetchInventory}
          />
          <WallpaperPicker
              visible={modalVisible}
              towerType={tower?.type!}
              onCancel={() => setModalVisible(false)}
              onSelect={async (wallKey) => {
                try {
                  setModalVisible(false);
                  await addFloor(nextLevel, wallKey);
                } catch (e: any) {
                  alert(e.message);
                }
              }}
          />

          {/* Scrollable tower floors */}
          {/* Scrollable tower floors */}
          <AnimatedScrollView
              style={gameStyles.scroll}
              contentContainerStyle={[
                gameStyles.contentContainer,
                { flexGrow: 1, justifyContent: 'flex-end' },
              ]}
              showsVerticalScrollIndicator={false}
              onScroll={() => {
                towerRef.current?.measureInWindow((x, y, w, h) => {
                  towerLayout.value = { x, y, width: w, height: h };
                });
              }}
              scrollEventThrottle={16}
          >
            {/* Add-Floor FAB */}
            <View style={styles.newFloorWrapper}>
              <FAB
                  icon="hammer"
                  style={styles.newFloorFab}
                  loading={floorBuyLoading}
                  onPress={() => {
                    const topLevel = floors[floors.length - 1]?.level ?? 0;
                    setNextLevel(topLevel + 1);
                    setModalVisible(true);
                  }}
              />
            </View>

            {/* Floors rendering */}
            <View
                ref={towerRef}
                style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}
            >
              {displayedFloors.map((fl, idx) => {
                // nur dann im Grid hover-Preview anzeigen, wenn man NICHT über der Drop-Zone ist
                const showPreview = !overReturnZone;
                const hover = showPreview && hoverPos?.floorIdx === idx ? hoverPos : null;
                const hoverSize =
                    showPreview && draggingItem
                        ? {
                          w: draggingItem.furniture_templates.width,
                          h: draggingItem.furniture_templates.height,
                        }
                        : null;

                return (
                    <Floor
                        key={fl.id}
                        floor={fl}
                        width={TOWER_WIDTH}
                        height={FLOOR_HEIGHT}
                        buildMode={buildMode}
                        placedItems={placedItems.filter((pi) => pi.floorId === fl.id)}
                        hoverPos={hover}
                        hoverSize={hoverSize}
                        loadingItemIds={loadingItems}
                        onCreateGesture={createGestureForItem}
                        onPlaceGesture={createGestureForPlaced}
                    />
                );
              })}
            </View>
          </AnimatedScrollView>


          {/* Build-mode toggle */}
          <GameHudButton
            onPress={() => setBuildMode((b) => !b)}
            color="#b58763"
            iconColor="#111c2d"
            icon={buildMode ? 'cancel' : 'briefcase'}
            bottom={190}
            right={20}
          />

          {/* Open Buy Menu */}
        <GameHudButton
          onPress={() => setBuyModalVisible(true)}
          color="#617782"
          iconColor="white"
          icon="cart-arrow-down"
          bottom={60}
          right={20}
        />

          {/* Inventory menu (slide/fade) */}
          {buildMode && (
              <BuildMenu
                  ref={buildMenuRef}
                  items={inventory}
                  onCreateGesture={createGestureForItem}
                  hidden={!!draggingItem}
                  onMenuLayout={() => {
                    buildMenuRef.current?.measureInWindow((x, y, w, h) => {
                      buildMenuLayout.value = { y, height: h };
                    });
                  }}
              />
          )}

          {/* Return zone (blinking) */}
          {buildMode && draggingPlaced && (
              <Animated.View
                  ref={boxRef}
                  onLayout={() => {
                    boxRef.current?.measureInWindow((x, y, w, h) => {
                      runOnUI(() => {
                        'worklet';
                        boxLayout.value = { y, height: h };
                      })();
                    });
                  }}
                  style={[styles.boxReturnZone, blinkStyle]}
              >
                <MaterialCommunityIcons
                    name="cube-outline"
                    size={64}
                    color="rgba(0,0,0,0.5)"
                />
                <Text>Zum Inventar zurücklegen</Text>
              </Animated.View>
          )}

          {/* Drag preview */}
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
    justifyContent: 'center',
    textAlign: 'center',
    backgroundColor: '#b58763',
    paddingHorizontal: 60,
    borderRadius: 20,
    borderColor: '#111c2d',
    borderWidth: 4,
    borderStyle: 'solid',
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
  boxReturnZone: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: SCREEN_HEIGHT * 0.2,
    backgroundColor: 'rgba(200,200,200,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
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
