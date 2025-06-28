// src/hooks/useDragAndDrop.ts

import { useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  withSpring,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { InventoryItemType } from '../models/BuildMenu';
import { FLOOR_HEIGHT } from '../styles/gameStyles';
import { PlacedItem, HoverState } from '../models/DragAndDrop';

/**
 * Custom hook to enable drag-and-drop functionality for both inventory items
 * and already placed items in a multi-floor grid.
 *
 * @param floorsCount     Number of floors in the tower/grid
 * @param buildMode       Whether we are in “build” mode (allows placing/returning)
 * @param occupied        SharedValue 3D-array marking occupied grid cells per floor
 * @param onPlace         Callback when an item is successfully dropped into a cell
 * @param onReturnToInventory
 *                         Callback when an item is returned to inventory via drop zone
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
  // React state: which item is currently being dragged (null if none)
  const [draggingItem, setDraggingItem] = useState<
    InventoryItemType | PlacedItem | null
  >(null);

  // Hover preview state: floor index, cell coords, and whether placement is valid
  const [hoverPos, setHoverPos] = useState<HoverState>(null);

  // Flags for whether the drag is currently over the build menu or return box
  const [overBuildMenu, setOverBuildMenu] = useState(false);
  const [overReturnZone, setOverReturnZone] = useState(false);

  // ===== Reanimated shared values =====

  // Current translation of the preview (absolute screen coords)
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);

  // Offset to center the preview under the touch point
  const offset = useSharedValue({ x: 0, y: 0 });

  // Original origin of the preview (for resetting if drop fails)
  const initialOrigin = useSharedValue({ x: 0, y: 0 });

  // Size of the preview element (matches furniture dimensions * cell size)
  const dragSize = useSharedValue({ width: 0, height: 0 });

  // Measured layout of the tower area (for drop hit-testing)
  const towerLayout = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });

  // Measured layout of the build menu (to detect menu hover)
  const buildMenuLayout = useSharedValue({ y: 0, height: 0 });

  // Measured layout of the return-to-inventory box
  const boxLayout = useSharedValue({ y: 0, height: 0 });

  // Flag indicating whether a drag gesture is active
  const isDragging = useSharedValue(false);

  // Scale for visual “pop” effect on long-press start
  const scale = useSharedValue(1);

  // Tracks if the item being dragged came from inventory (true) or was already placed (false)
  const isFromInventory = useSharedValue(false);

  // Internal flags mirroring overBuildMenu / overReturnZone for useAnimatedReaction
  const overMenuSV = useSharedValue(false);
  const overBoxSV = useSharedValue(false);

  // Base coordinates for relative Pan translation
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  // ===== Animated style for the drag preview =====
  const dragStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: translationX.value - offset.value.x,
    top: translationY.value - offset.value.y,
    width: dragSize.value.width,
    height: dragSize.value.height,
    zIndex: 1000,
    transform: [{ scale: scale.value }],
  }));

  // ===== Reactions for hover detection =====

  // Detect when dragging over the build menu (only valid for inventory items)
  useAnimatedReaction(
    () => ({
      dragging: isDragging.value,
      build: buildMode,
      fromInv: isFromInventory.value,
      y: translationY.value,
      menuY: buildMenuLayout.value.y,
      menuH: buildMenuLayout.value.height,
    }),
    (curr, prev) => {
      const over =
        curr.dragging &&
        curr.build &&
        curr.fromInv &&
        curr.y > curr.menuY &&
        curr.y < curr.menuY + curr.menuH;
      overMenuSV.value = over;
      // @ts-ignore
      if (over !== prev?.over) {
        runOnJS(setOverBuildMenu)(over);
      }
      return { over };
    },
  );

  // Detect when dragging over the return-to-inventory box (only for placed items)
  useAnimatedReaction(
    () => ({
      dragging: isDragging.value,
      fromInv: isFromInventory.value,
      y: translationY.value,
      boxY: boxLayout.value.y,
      boxH: boxLayout.value.height,
    }),
    (curr, prev) => {
      const over =
        curr.dragging &&
        !curr.fromInv &&
        curr.y > curr.boxY &&
        curr.y < curr.boxY + curr.boxH;
      overBoxSV.value = over;
      // @ts-ignore
      if (over !== prev?.over) {
        runOnJS(setOverReturnZone)(over);
      }
      return { over };
    },
  );

  // ===== Common end-of-gesture logic =====
  const commonOnEnd = (e: any) => {
    'worklet';

    // Compute relative drop coords within tower
    const { x: tx, y: ty, width } = towerLayout.value;
    const totalH = floorsCount * FLOOR_HEIGHT;
    const relX = e.absoluteX - tx;
    const relY = e.absoluteY - ty;

    // 1) If over return box and item was placed, return it to inventory
    if (overBoxSV.value && !isFromInventory.value && draggingItem) {
      runOnJS(onReturnToInventory)(draggingItem);
      // Snap preview back to its origin
      translationX.value = initialOrigin.value.x + offset.value.x;
      translationY.value = initialOrigin.value.y + offset.value.y;
      runOnJS(setDraggingItem)(null);
      runOnJS(setHoverPos)(null);
      isDragging.value = false;
      return;
    }

    // 2) If over build menu and item was new, cancel placement
    if (
      buildMode &&
      overMenuSV.value &&
      isFromInventory.value &&
      draggingItem
    ) {
      runOnJS(onReturnToInventory)(draggingItem);
      translationX.value = initialOrigin.value.x + offset.value.x;
      translationY.value = initialOrigin.value.y + offset.value.y;
      runOnJS(setDraggingItem)(null);
      runOnJS(setHoverPos)(null);
      isDragging.value = false;
      return;
    }

    // 3) Attempt to place into grid
    let dropped = false;
    if (
      relX >= 0 &&
      relX <= width &&
      relY >= 0 &&
      relY < totalH &&
      draggingItem
    ) {
      const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
      if (floorIdx >= 0 && floorIdx < floorsCount) {
        const cellW = width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        const rawX = relX - offset.value.x;
        const rawY = relY - floorIdx * FLOOR_HEIGHT - offset.value.y;
        const cellX = Math.round(rawX / cellW);
        const cellY = Math.round(rawY / cellH);
        const w = draggingItem.furniture_templates.width;
        const h = draggingItem.furniture_templates.height;

        // Check bounds and collisions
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
          if (free) {
            dropped = true;
            // Snap to grid cell
            translationX.value = tx + cellX * cellW + offset.value.x;
            translationY.value =
              ty + floorIdx * FLOOR_HEIGHT + cellY * cellH + offset.value.y;
            runOnJS(onPlace)(draggingItem, floorIdx, cellX, cellY);
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
          }
        }
      }
    }

    // 4) If drop was invalid, reset preview back to origin
    if (!dropped) {
      translationX.value = initialOrigin.value.x + offset.value.x;
      translationY.value = initialOrigin.value.y + offset.value.y;
      runOnJS(setDraggingItem)(null);
      runOnJS(setHoverPos)(null);
    }

    isDragging.value = false;
  };

  // ===== Gesture for new inventory items =====
  // @ts-ignore
  const createGestureForItem = (item: InventoryItemType): Gesture => {
    const w = item.furniture_templates.width;
    const h = item.furniture_templates.height;

    // LongPress starts the drag
    const longPress = Gesture.LongPress()
      .minDuration(100)
      .onStart(e => {
        'worklet';
        isDragging.value = true;
        isFromInventory.value = true;
        scale.value = withSequence(withSpring(1.2), withSpring(1));

        // Calculate preview dimensions and centering offset
        const { width } = towerLayout.value;
        const cellW = width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        dragSize.value = { width: w * cellW, height: h * cellH };
        offset.value = {
          x: dragSize.value.width / 2,
          y: dragSize.value.height / 2,
        };

        // Anchor preview at initial touch point
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
        startX.value = translationX.value;
        startY.value = translationY.value;

        runOnJS(setDraggingItem)(item);
      });

    // Pan updates the preview relative to start
    const pan = Gesture.Pan()
      .onUpdate(e => {
        'worklet';
        if (!isDragging.value) return;
        translationX.value = startX.value + e.translationX;
        translationY.value = startY.value + e.translationY;

        // Compute hoverPos exactly as in placement logic
        const { x: tx, y: ty, width } = towerLayout.value;
        const relX = translationX.value - tx;
        const relY = translationY.value - ty;
        const totalH = floorsCount * FLOOR_HEIGHT;

        let hover: HoverState = null;
        if (relX >= 0 && relX <= width && relY >= 0 && relY <= totalH) {
          const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
          const cellW = width / 10;
          const cellH = FLOOR_HEIGHT / 10;
          const rawX = relX - offset.value.x;
          const rawY = relY - floorIdx * FLOOR_HEIGHT - offset.value.y;
          const cellX = Math.round(rawX / cellW);
          const cellY = Math.round(rawY / cellH);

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
      })
      .onEnd(commonOnEnd);

    return Gesture.Simultaneous(longPress, pan);
  };

  // ===== Gesture for items already placed in the grid =====
  // @ts-ignore
  const createGestureForPlaced = (pi: PlacedItem): Gesture => {
    const w = pi.furniture_templates.width;
    const h = pi.furniture_templates.height;

    // LongPress starts the drag
    const longPress = Gesture.LongPress()
      .minDuration(100)
      .onStart(e => {
        'worklet';
        isDragging.value = true;
        isFromInventory.value = false;
        scale.value = withSequence(withSpring(1.2), withSpring(1));

        // Calculate preview dimensions and centering offset
        const { width } = towerLayout.value;
        const cellW = width / 10;
        const cellH = FLOOR_HEIGHT / 10;
        dragSize.value = { width: w * cellW, height: h * cellH };
        offset.value = {
          x: dragSize.value.width / 2,
          y: dragSize.value.height / 2,
        };

        // Anchor preview at initial touch point
        translationX.value = e.absoluteX;
        translationY.value = e.absoluteY;
        startX.value = translationX.value;
        startY.value = translationY.value;

        runOnJS(setDraggingItem)(pi);
      });

    // Pan updates the preview relative to start
    const pan = Gesture.Pan()
      .onUpdate(e => {
        'worklet';
        if (!isDragging.value) return;
        translationX.value = startX.value + e.translationX;
        translationY.value = startY.value + e.translationY;

        // Compute hoverPos just like for inventory items
        const { x: tx, y: ty, width } = towerLayout.value;
        const relX = translationX.value - tx;
        const relY = translationY.value - ty;
        const totalH = floorsCount * FLOOR_HEIGHT;

        let hover: HoverState = null;
        if (relX >= 0 && relX <= width && relY >= 0 && relY <= totalH) {
          const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
          const cellW = width / 10;
          const cellH = FLOOR_HEIGHT / 10;
          const rawX = relX - offset.value.x;
          const rawY = relY - floorIdx * FLOOR_HEIGHT - offset.value.y;
          const cellX = Math.round(rawX / cellW);
          const cellY = Math.round(rawY / cellH);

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
      })
      .onEnd(commonOnEnd);

    return Gesture.Simultaneous(longPress, pan);
  };

  return {
    draggingItem,
    hoverPos,
    overBuildMenu,
    overReturnZone,
    dragStyle,
    createGestureForItem,
    createGestureForPlaced,
    towerLayout,
    buildMenuLayout,
    boxLayout,
  };
}
