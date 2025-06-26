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

export function useDragAndDrop(
    floorsCount: number,
    buildMode: boolean,
    occupied: Animated.SharedValue<boolean[][][]>,
    onPlace: (
        item: InventoryItemType | PlacedItem,
        floorIdx: number,
        cellX: number,
        cellY: number
    ) => void,
    onReturnToInventory: (item: InventoryItemType | PlacedItem) => void
) {
    // React state
    const [draggingItem, setDraggingItem] = useState<
        InventoryItemType | PlacedItem | null
    >(null);
    const [hoverPos, setHoverPos] = useState<HoverState>(null);
    const [overBuildMenu, setOverBuildMenu] = useState(false);
    const [overReturnZone, setOverReturnZone] = useState(false);

    // Reanimated shared values
    const translationX    = useSharedValue(0);
    const translationY    = useSharedValue(0);
    const offset          = useSharedValue({ x: 0, y: 0 });
    const initialOrigin   = useSharedValue({ x: 0, y: 0 });
    const dragSize        = useSharedValue({ width: 0, height: 0 });
    const towerLayout     = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
    const buildMenuLayout = useSharedValue({ y: 0, height: 0 });
    const boxLayout       = useSharedValue({ y: 0, height: 0 });
    const isDragging      = useSharedValue(false);
    const scale           = useSharedValue(1);
    const isFromInventory = useSharedValue(false);
    const overMenuSV      = useSharedValue(false);
    const overBoxSV       = useSharedValue(false);

    // Animated style for drag preview
    const dragStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left:   translationX.value - offset.value.x,
        top:    translationY.value - offset.value.y,
        width:  dragSize.value.width,
        height: dragSize.value.height,
        zIndex: 1000,
        transform: [{ scale: scale.value }],
    }));

    // Reaction: detect hovering over BuildMenu (only for inventory items)
    useAnimatedReaction(
        () => ({
            dragging: isDragging.value,
            build:    buildMode,
            y:        translationY.value,
            menuY:    buildMenuLayout.value.y,
            menuH:    buildMenuLayout.value.height,
            fromInv:  isFromInventory.value,
        }),
        (curr, prev) => {
            const over =
                curr.dragging &&
                curr.build &&
                curr.fromInv &&
                curr.y > curr.menuY &&
                curr.y < curr.menuY + curr.menuH;

            overMenuSV.value = over;
            if (over !== prev?.over) {
                runOnJS(setOverBuildMenu)(over);
            }
            return { over };
        }
    );

    // Reaction: detect hovering over Return-Box (only for placed items)
    useAnimatedReaction(
        () => ({
            dragging: isDragging.value,
            y:        translationY.value,
            boxY:     boxLayout.value.y,
            boxH:     boxLayout.value.height,
            fromInv:  isFromInventory.value,
        }),
        (curr, prev) => {
            const over =
                curr.dragging &&
                !curr.fromInv &&
                curr.y > curr.boxY &&
                curr.y < curr.boxY + curr.boxH;

            overBoxSV.value = over;
            if (over !== prev?.over) {
                runOnJS(setOverReturnZone)(over);
            }
            return { over };
        }
    );

    // Common end-of-gesture handler
    const commonOnEnd = (e: any) => {
        'worklet';

        const { x: tx, y: ty, width } = towerLayout.value;
        const totalH = floorsCount * FLOOR_HEIGHT;
        const relX = e.absoluteX - tx;
        const relY = e.absoluteY - ty;

        // 1) Return placed item via box
        if (overBoxSV.value && !isFromInventory.value && draggingItem) {
            runOnJS(onReturnToInventory)(draggingItem);
            translationX.value = initialOrigin.value.x + offset.value.x;
            translationY.value = initialOrigin.value.y + offset.value.y;
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
            isDragging.value = false;
            return;
        }

        // 2) Return new item via BuildMenu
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

        // 3) Place into grid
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
                const rawX  = relX - offset.value.x;
                const rawY  = relY - floorIdx * FLOOR_HEIGHT - offset.value.y;
                const cellX = Math.round(rawX / cellW);
                const cellY = Math.round(rawY / cellH);
                const w     = draggingItem.furniture_templates.width;
                const h     = draggingItem.furniture_templates.height;

                if (
                    cellX >= 0 &&
                    cellX + w <= 10 &&
                    cellY >= 0 &&
                    cellY + h <= 10
                ) {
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
                        translationX.value = tx + cellX * cellW + offset.value.x;
                        translationY.value =
                            ty +
                            floorIdx * FLOOR_HEIGHT +
                            cellY * cellH +
                            offset.value.y;

                        runOnJS(onPlace)(
                            draggingItem,
                            floorIdx,
                            cellX,
                            cellY
                        );
                        runOnJS(setDraggingItem)(null);
                        runOnJS(setHoverPos)(null);
                    }
                }
            }
        }

        // 4) Reset if nothing matched
        if (!dropped) {
            translationX.value = initialOrigin.value.x + offset.value.x;
            translationY.value = initialOrigin.value.y + offset.value.y;
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
        }
        isDragging.value = false;
    };

    // Gesture for new inventory items
    const createGestureForItem = (item: InventoryItemType): Gesture => {
        const w = item.furniture_templates.width;
        const h = item.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(100)
            .onStart((e) => {
                'worklet';
                isDragging.value = true;
                isFromInventory.value = true;

                scale.value = withSequence(withSpring(1.2), withSpring(1));

                const { width } = towerLayout.value;
                const cellW = width / 10;
                const cellH = FLOOR_HEIGHT / 10;
                dragSize.value = { width: w * cellW, height: h * cellH };
                offset.value = {
                    x: dragSize.value.width / 2,
                    y: dragSize.value.height / 2,
                };
                initialOrigin.value = {
                    x: e.absoluteX - offset.value.x,
                    y: e.absoluteY - offset.value.y,
                };
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
                runOnJS(setDraggingItem)(item);
            });

        const pan = Gesture.Pan()
            .onUpdate((e) => {
                'worklet';
                if (!isDragging.value) return;

                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;

                // compute hoverPos
                const { x: tx, y: ty, width } = towerLayout.value;
                const relX = e.absoluteX - tx;
                const relY = e.absoluteY - ty;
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

                    if (
                        cellX >= 0 &&
                        cellX + w <= 10 &&
                        cellY >= 0 &&
                        cellY + h <= 10
                    ) {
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

    // Gesture for already placed items
    const createGestureForPlaced = (pi: PlacedItem): Gesture => {
        const w = pi.furniture_templates.width;
        const h = pi.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(100)
            .onStart((e) => {
                'worklet';
                isDragging.value = true;
                isFromInventory.value = false;

                scale.value = withSequence(withSpring(1.2), withSpring(1));

                const { width } = towerLayout.value;
                const cellW = width / 10;
                const cellH = FLOOR_HEIGHT / 10;
                dragSize.value = { width: w * cellW, height: h * cellH };
                offset.value = {
                    x: dragSize.value.width / 2,
                    y: dragSize.value.height / 2,
                };
                initialOrigin.value = {
                    x: e.absoluteX - offset.value.x,
                    y: e.absoluteY - offset.value.y,
                };
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
                runOnJS(setDraggingItem)(pi);
            });

        const pan = Gesture.Pan()
            .onUpdate((e) => {
                'worklet';
                if (!isDragging.value) return;

                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;

                // compute hoverPos (same logic as above)
                const { x: tx, y: ty, width } = towerLayout.value;
                const relX = e.absoluteX - tx;
                const relY = e.absoluteY - ty;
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

                    if (
                        cellX >= 0 &&
                        cellX + w <= 10 &&
                        cellY >= 0 &&
                        cellY + h <= 10
                    ) {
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
