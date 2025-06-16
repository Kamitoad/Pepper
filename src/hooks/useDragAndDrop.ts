import { useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  runOnJS,
} from 'react-native-reanimated';
import { InventoryItemType } from '../models/BuildMenu';
import { FLOOR_HEIGHT } from '../styles/gameStyles';
import { PlacedItem, HoverState } from '../models/DragAndDrop';

/**
 * Hook: useDragAndDrop
 *
 * Manages drag & drop of furniture items onto a multi-floor grid,
 * including returning items to the inventory.
 *
 * @param floorsCount         number of floors in the tower
 * @param buildMode           whether we're in build/edit mode
 * @param occupied            shared animated value: 3D array [floor][row][col] of occupied cells
 * @param onPlace             callback when an item is placed on the grid
 * @param onReturnToInventory callback when an item is returned to inventory
 */
export function useDragAndDrop(
  floorsCount: number,
  buildMode: boolean,
  occupied: Animated.SharedValue<boolean[][][]>,
  onPlace: (
    item: InventoryItemType | PlacedItem,
    floorIdx: number,
    cellX: number,
    cellY: number,
  ) => void,
  onReturnToInventory: (item: InventoryItemType | PlacedItem) => void,
) {
  // Local React state
  const [draggingItem, setDraggingItem] = useState<
    InventoryItemType | PlacedItem | null
  >(null);
  const [hoverPos, setHoverPos] = useState<HoverState>(null);
  const [overBuildMenu, setOverBuildMenu] = useState(false);

  // Animated shared values for gesture tracking
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);
  const offset = useSharedValue({ x: 0, y: 0 }); // pointer offset within item
  const initialOrigin = useSharedValue({ x: 0, y: 0 }); // original top-left of item
  const dragSize = useSharedValue({ width: 0, height: 0 }); // computed size of draggable preview
  const towerLayout = useSharedValue({ x: 0, y: 0, width: 0, height: 0 }); // tower container layout
  const buildMenuLayout = useSharedValue({ y: 0, height: 0 }); // build menu layout
  const overMenuSV = useSharedValue(false); // whether pointer is over build menu area
  const isDragging = useSharedValue(false); // whether a drag is in progress

  /**
   * Animated reaction to update `overBuildMenu` whenever
   * the pointer moves in build mode over the menu area.
   */
  useAnimatedReaction(
    () => ({
      y: translationY.value,
      dragging: isDragging.value,
      build: buildMode,
      menuY: buildMenuLayout.value.y,
      menuH: buildMenuLayout.value.height,
    }),
    (curr, prev) => {
      // pointer is over the build menu region?
      const over =
        curr.dragging &&
        curr.build &&
        curr.y > curr.menuY &&
        curr.y < curr.menuY + curr.menuH;
      overMenuSV.value = over;
      // if the over-state changed, sync to React state
      // @ts-ignore

      if (over !== prev?.over) {
        runOnJS(setOverBuildMenu)(over);
      }
      return { over };
    },
  );

  /**
   * Common end-of-gesture logic for both new and existing items.
   * Determines whether to place on grid or return to inventory.
   */
  const commonOnEnd = (e: any) => {
    'worklet';
    let dropped = false;
    const layout = towerLayout.value;
    const totalH = floorsCount * FLOOR_HEIGHT;
    // calculate pointer relative to tower
    const relX = e.absoluteX - layout.x;
    const relY = e.absoluteY - layout.y;

    // if dropping over build menu in build mode, return to inventory
    if (buildMode && overMenuSV.value && draggingItem) {
      runOnJS(onReturnToInventory)(draggingItem);
      // reset translation & state
      translationX.value = initialOrigin.value.x + offset.value.x;
      translationY.value = initialOrigin.value.y + offset.value.y;
      runOnJS(setDraggingItem)(null);
      runOnJS(setHoverPos)(null);
      isDragging.value = false;
      return;
    }

    // check if drop is inside tower bounds
    const inside =
      relX >= 0 && relX <= layout.width && relY >= 0 && relY < totalH;
    if (inside && draggingItem) {
      // determine target floor index
      const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
      if (floorIdx >= 0 && floorIdx < floorsCount) {
        // compute cell size
        const cellW = layout.width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        const innerY = relY - floorIdx * FLOOR_HEIGHT;
        const cellX = Math.floor(relX / cellW);
        const cellY = Math.floor(innerY / cellH);
        const w = draggingItem.furniture_templates.width;
        const h = draggingItem.furniture_templates.height;
        // check bounds on grid
        if (cellX >= 0 && cellX + w <= 10 && cellY >= 0 && cellY + h <= 10) {
          // check occupancy
          const occ = occupied.value[floorIdx];
          let free = true;
          for (let dy = 0; dy < h && free; dy++) {
            for (let dx = 0; dx < w; dx++) {
              if (occ[cellY + dy][cellX + dx]) {
                free = false;
                break;
              }
            }
          }
          // if free, commit the drop
          if (free) {
            dropped = true;
            // snap translation to grid cell
            translationX.value = layout.x + cellX * cellW + offset.value.x;
            translationY.value =
              layout.y +
              floorIdx * FLOOR_HEIGHT +
              cellY * cellH +
              offset.value.y;
            runOnJS(onPlace)(draggingItem, floorIdx, cellX, cellY);
            // clear preview
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
          }
        }
      }
    }

    // if drop was invalid, reset to origin
    if (!dropped) {
      translationX.value = initialOrigin.value.x + offset.value.x;
      translationY.value = initialOrigin.value.y + offset.value.y;
      runOnJS(setDraggingItem)(null);
      runOnJS(setHoverPos)(null);
    }
    isDragging.value = false;
  };

  /**
   * Create gesture for a new inventory item being placed.
   * Combines a long-press to pick up and a pan to drag.
   */
  // @ts-ignore

  const createGestureForItem = (item: InventoryItemType): Gesture => {
    const w = item.furniture_templates.width;
    const h = item.furniture_templates.height;

    // Long press to start dragging
    const longPress = Gesture.LongPress()
      .minDuration(200)
      .onStart(e => {
        'worklet';
        isDragging.value = true;
        const layout = towerLayout.value;
        const cellW = layout.width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        // compute preview size and offsets
        dragSize.value = { width: w * cellW, height: h * cellH };
        offset.value = { x: e.x, y: e.y };
        initialOrigin.value = { x: e.absoluteX - e.x, y: e.absoluteY - e.y };
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
        runOnJS(setDraggingItem)(item);
      });

    // Pan to move the item around
    const pan = Gesture.Pan()
      .onUpdate(e => {
        'worklet';
        if (!isDragging.value) return;
        const layout = towerLayout.value;
        const relX = e.absoluteX - layout.x;
        const relY = e.absoluteY - layout.y;
        const totalH = floorsCount * FLOOR_HEIGHT;
        let hover: HoverState = null;

        // compute hover preview if inside bounds
        if (relX >= 0 && relX <= layout.width && relY >= 0 && relY <= totalH) {
          const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
          const cellW = layout.width / 10;
          const cellH = FLOOR_HEIGHT / 10;
          const innerY = relY - floorIdx * FLOOR_HEIGHT;
          const cellX = Math.floor(relX / cellW);
          const cellY = Math.floor(innerY / cellH);
          if (cellX >= 0 && cellX + w <= 10 && cellY >= 0 && cellY + h <= 10) {
            const occ = occupied.value[floorIdx];
            let free = true;
            for (let dy = 0; dy < h && free; dy++) {
              for (let dx = 0; dx < w; dx++) {
                if (occ[cellY + dy][cellX + dx]) {
                  free = false;
                  break;
                }
              }
            }
            hover = { floorIdx, cellX, cellY, valid: free };
          }
        }
        runOnJS(setHoverPos)(hover);
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
      })
      .onEnd(commonOnEnd);

    // run both longPress and pan in parallel
    return Gesture.Simultaneous(longPress, pan);
  };

  /**
   * Create gesture for moving an already placed item.
   * Same logic as for inventory items, but starts from its placed state.
   */
  // @ts-ignore

  const createGestureForPlaced = (pi: PlacedItem): Gesture => {
    const w = pi.furniture_templates.width;
    const h = pi.furniture_templates.height;

    const longPress = Gesture.LongPress()
      .minDuration(200)
      .onStart(e => {
        'worklet';
        isDragging.value = true;
        const layout = towerLayout.value;
        const cellW = layout.width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        dragSize.value = { width: w * cellW, height: h * cellH };
        offset.value = { x: e.x, y: e.y };
        initialOrigin.value = { x: e.absoluteX - e.x, y: e.absoluteY - e.y };
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
        runOnJS(setDraggingItem)(pi);
      });

    const pan = Gesture.Pan()
      .onUpdate(e => {
        'worklet';
        if (!isDragging.value) return;
        const layout = towerLayout.value;
        const relX = e.absoluteX - layout.x;
        const relY = e.absoluteY - layout.y;
        const totalH = floorsCount * FLOOR_HEIGHT;
        let hover: HoverState = null;

        if (relX >= 0 && relX <= layout.width && relY >= 0 && relY <= totalH) {
          const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
          const cellW = layout.width / 10;
          const cellH = FLOOR_HEIGHT / 10;
          const innerY = relY - floorIdx * FLOOR_HEIGHT;
          const cellX = Math.floor(relX / cellW);
          const cellY = Math.floor(innerY / cellH);
          if (cellX >= 0 && cellX + w <= 10 && cellY >= 0 && cellY + h <= 10) {
            const occ = occupied.value[floorIdx];
            let free = true;
            for (let dy = 0; dy < h && free; dy++) {
              for (let dx = 0; dx < w; dx++) {
                if (occ[cellY + dy][cellX + dx]) {
                  free = false;
                  break;
                }
              }
            }
            hover = { floorIdx, cellX, cellY, valid: free };
          }
        }
        runOnJS(setHoverPos)(hover);
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
      })
      .onEnd(commonOnEnd);

    return Gesture.Simultaneous(longPress, pan);
  };

  // Animated style for the dragging preview
  const dragStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: translationX.value - offset.value.x,
    top: translationY.value - offset.value.y,
    width: dragSize.value.width,
    height: dragSize.value.height,
    zIndex: 1000, // bring to front
  }));

  // Expose state and gesture creators to the component
  return {
    draggingItem,
    hoverPos,
    overBuildMenu,
    dragStyle,
    createGestureForItem,
    createGestureForPlaced,
    towerLayout,
    buildMenuLayout,
  };
}
