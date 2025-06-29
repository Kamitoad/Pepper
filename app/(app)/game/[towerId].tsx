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
import {
  gameStyles,
  TOWER_WIDTH,
  FLOOR_HEIGHT,
} from '../../../src/styles/gameStyles';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FurnitureTemplate } from '../../../src/models/Tower';
import NewTaskButton from '../../../src/components/FormElements/NewTaskButton';
import GameHudButton from '../../../src/components/game/GameHudButton';
import ErrorModal from '../../../src/components/ErrorModal';
import LoadingScreen from '../../../src/components/LoadingScreen';
import { build } from 'metro/src/shared/output/bundle';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
// Create an animated version of ScrollView
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);
// Background images for different tower types
const OFFICE_BG = require('../../../src/assets/backgrounds/OfficeBackground.jpg');
const RESTAURANT_BG = require('../../../src/assets/backgrounds/RestaurantBackground.jpg');
const BORDER = StyleSheet.flatten(gameStyles.floor).borderWidth as number;

export default function TowerScreen() {
  // Router & query params for towerId and currencyId
  const router = useRouter();
  const { towerId, currencyId } = useLocalSearchParams<{
    towerId: string;
    currencyId: string;
  }>();
  // Authenticated user
  const { session } = useAuth();
  const userId = session?.user.id;

  // State to track when inventory has finished initial load
  const [inventoryLoaded, setInventoryLoaded] = useState(false);

  // Fetch tower and floors data
  const {
    tower,
    floors,
    loading: towerLoading,
    error: towerError,
    refetch,
  } = useTowerData(towerId, userId);
  // Reverse order so top floor renders at bottom
  const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

  // Hook to add a new floor (buy operation)
  const { addFloor, loading: floorBuyLoading } = useFloorOps(
    userId,
    towerId,
    tower?.type,
    refetch,
  );
  const allowedType = tower?.type.replace('Tower', 'Floor');

  // Inventory data for placing furniture
  const {
    inventory,
    setInventory,
    loading: invLoading,
    error: invError,
    refetch: refetchInventory,
  } = useInventory(userId, allowedType);

  // Once inventory finishes loading, mark as loaded
  useEffect(() => {
    if (!invLoading && !inventoryLoaded) {
      setInventoryLoaded(true);
    }
  }, [invLoading, inventoryLoaded]);

  // Furniture operations (place, move, remove)
  const {
    placeFromInventory,
    moveExisting,
    removeToInventory,
    placedItems,
    setPlacedItems,
  } = useFurnitureOps(userId);

  // Track IDs of items currently in network operations
  const [loadingItems, setLoadingItems] = useState<string[]>([]);
  // Compute which grid cells are occupied
  const occupiedGrid = useOccupiedGrid(displayedFloors, placedItems);
  // Build mode toggles whether placement UI is shown
  const [buildMode, setBuildMode] = useState(false);

  // Refs to measure layout for drop calculations
  const towerRef = useRef<View>(null);
  const buildMenuRef = useRef<View>(null);
  const boxRef = useRef<View>(null);

  // Shared animated value for blinking the return box
  const blink = useSharedValue(1);

  // Initialize placedItems state when floors & inventory data arrive
  useEffect(() => {
    if (!towerLoading && !invLoading) {
      const initial: {
        floorId: string;
        pos_y: number;
        pos_x: number;
        id: string;
        furniture_templates: FurnitureTemplate;
        furniture_id: string;
      }[] = floors.flatMap(fl =>
        fl.user_furniture.map(u => ({
          id: u.id,
          floorId: fl.id,
          furniture_id: u.templateid,
          pos_x: u.pos_x,
          pos_y: u.pos_y,
          furniture_templates: u.furniture_templates,
        })),
      );
      // Populate hook state
      // @ts-ignore
      setPlacedItems(initial);
    }
  }, [towerLoading, invLoading, floors, setPlacedItems]);

  // Refetch both inventory and tower data whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      if (userId && allowedType) {
        refetchInventory();
        refetch();
      }
    }, [userId, allowedType, refetchInventory, refetch]),
  );

  // Handler to place or move an item at a given cell
  const handlePlace = async (
    item: InventoryItemType | PlacedItem,
    floorIdx: number,
    cellX: number,
    cellY: number,
  ) => {
    // Optimistically mark this item as loading
    // @ts-ignore
    setLoadingItems(ids => [...ids, item.id]);
    try {
      const floorId = displayedFloors[floorIdx].id;
      if ('floorId' in item) {
        // Move existing furniture
        await moveExisting(item, floorId, cellX, cellY);
      } else {
        // Place new furniture from inventory
        await placeFromInventory(item, floorId, cellX, cellY);
        // Remove from inventory list
        setInventory(inv => inv.filter(i => i.id !== item.id));
      }
    } finally {
      // Clear loading state
      setLoadingItems(ids => ids.filter(id => id !== item.id));
    }
  };

  // Handler to return a placed item back to inventory
  const handleReturn = async (item: PlacedItem) => {
    setLoadingItems(ids => [...ids, item.id]);
    try {
      const newInvItem = await removeToInventory(item);
      // Add returned item to inventory state
      setInventory(inv => [newInvItem, ...inv.filter(i => i.id !== item.id)]);
    } finally {
      setLoadingItems(ids => ids.filter(id => id !== item.id));
    }
  };

  // Setup drag-and-drop gestures and state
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
    handleReturn,
  );

  // Measure tower area for drop calculations
  useEffect(() => {
    towerRef.current?.measureInWindow((x, y, w, h) => {
      towerLayout.value = {
        x: x + BORDER,
        y: y + BORDER,
        width: w - 2 * BORDER,
        height: h - 2 * BORDER,
      };
    });
  }, [towerLayout]);

  // Measure return box position for drop logic
  useEffect(() => {
    boxRef.current?.measureInWindow((x, y, w, h) => {
      runOnUI(() => {
        'worklet';
        boxLayout.value = { y, height: h };
      })();
    });
  }, [boxLayout]);

  // Animate blinking of the return zone when dragging over it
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
            withTiming(1, { duration: 500 }),
          ),
          -1,
          true,
        );
      } else {
        blink.value = withTiming(1, { duration: 200 });
      }
    })();
  }, [buildMode, draggingItem, overReturnZone]);

  // Animated style for return box blinking
  const blinkStyle = useAnimatedStyle(() => ({
    opacity: blink.value,
  }));

  // Whether currently dragging a placed item
  const draggingPlaced = Boolean(draggingItem && 'floorId' in draggingItem);

  // State for controlling modals and next floor level
  const [nextLevel, setNextLevel] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [buyModalVisible, setBuyModalVisible] = useState(false);
  const [errorVisible, setErrorVisible] = useState(false);

  // Show loading spinner until both tower and inventory are ready
  if (towerLoading || (!inventoryLoaded && invLoading)) {
    return <LoadingScreen />;
  }

  // Choose background based on tower type
  const bgSource = tower?.type === 'todoTower' ? RESTAURANT_BG : OFFICE_BG;

  // Error handling UIs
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
    // Background image wrapper
    <ImageBackground
      source={bgSource}
      style={styles.background}
      imageStyle={{ resizeMode: 'cover' }}
    >
      {/* Core screen content */}
      <View style={styles.overlay}>
        {/* Modal to buy furniture items */}
        <BuyMenuModal
          visible={buyModalVisible}
          towerType={tower.type!}
          currencyId={Number(currencyId)}
          onClose={() => setBuyModalVisible(false)}
          onBuySuccess={refetchInventory}
        />

        {/* Modal to pick wallpaper for a new floor */}
        <WallpaperPicker
          visible={modalVisible}
          towerType={tower.type!}
          currencyId={Number(currencyId)}
          onCancel={() => setModalVisible(false)}
          onSelect={async wallKey => {
            try {
              setModalVisible(false);
              await addFloor(nextLevel, wallKey);
            } catch (e: any) {
              setErrorVisible(true);
            }
          }}
        />

        {/* Scrollable view of all floors */}
        <AnimatedScrollView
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
          <ErrorModal
            visible={errorVisible}
            onClose={() => setErrorVisible(false)}
            message="Du hast leider nicht genügend Geld für das Möbelstück"
            title="Nicht genug Geld"
          />
          {/* Button to add a new floor (launches wallpaper picker) */}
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

          {/* Render each floor in reverse order */}
          <View
            ref={towerRef}
            style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}
          >
            {displayedFloors.map((fl, idx) => {
              // Show hover only when not over the return zone
              const showPreview = !overReturnZone;
              const hover =
                showPreview && hoverPos?.floorIdx === idx ? hoverPos : null;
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
                  placedItems={placedItems.filter(pi => pi.floorId === fl.id)}
                  hoverPos={hover}
                  hoverSize={hoverSize}
                  // @ts-ignore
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
          onPress={() => setBuildMode(b => !b)}
          color="#b58763"
          iconColor="#111c2d"
          icon={buildMode ? 'cancel' : 'briefcase'}
          bottom={190}
          right={20}
        />

        {/* Open Buy Menu */}
        {!buildMode && (
          <GameHudButton
            onPress={() => setBuyModalVisible(true)}
            color="#617782"
            iconColor="white"
            icon="cart-arrow-down"
            bottom={60}
            right={20}
          />
        )}

        {/* Build menu with inventory when in build mode */}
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

        {/* Return-to-inventory drop zone */}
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
            <Text>Return to inventory</Text>
          </Animated.View>
        )}

        {/* Preview of the dragged item */}
        {draggingItem && (
          <Animated.View style={dragStyle}>
            <View style={styles.preview}>
              <Text>{draggingItem.furniture_templates.name}</Text>
            </View>
          </Animated.View>
        )}
      </View>

      {/* Red outline overlay when build mode is active */}
      {buildMode && (
        <View style={styles.buildBorderOverlay} pointerEvents="none" />
      )}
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
  // Red outline overlay for build mode
  buildBorderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 4,
    borderColor: 'red',
    zIndex: 999,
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
