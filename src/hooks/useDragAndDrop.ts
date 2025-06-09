// src/hooks/useDragAndDrop.ts
import { useState } from 'react';
import { View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedReaction,
    runOnJS,
} from 'react-native-reanimated';
import { InventoryItemType } from '../components/game/BuildMenu';
import { FLOOR_HEIGHT } from '../styles/gameStyles';

export type PlacedItem = InventoryItemType & {
    id: string;
    floorId: string;
    pos_x: number;
    pos_y: number;
};

type HoverState = { floorIdx: number; cellX: number; cellY: number; valid: boolean } | null;

/**
 * Hook für Drag & Drop von Inventar- und platzierten Items.
 * @param floorsCount Anzahl der Etagen im Turm
 * @param buildMode Ob sich die UI im Build-Mode befindet
 * @param occupied SharedValue mit dem 3D-Belegungsraster [etage][y][x]
 * @param onPlace Callback, wenn ein Item erfolgreich auf einer Etage abgelegt wurde
 * @param onReturnToInventory Callback, wenn ein Item zurück ins Inventar geht
 */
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
    const [draggingItem, setDraggingItem] = useState<
        InventoryItemType | PlacedItem | null
    >(null);
    const [hoverPos, setHoverPos] = useState<HoverState>(null);
    const [overBuildMenu, setOverBuildMenu] = useState(false);

    // SharedValues für Animation & Layout
    const translationX = useSharedValue(0);
    const translationY = useSharedValue(0);
    const offset = useSharedValue({ x: 0, y: 0 });
    const initialOrigin = useSharedValue({ x: 0, y: 0 });
    const dragSize = useSharedValue({ width: 0, height: 0 });
    const towerLayout = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
    const buildMenuLayout = useSharedValue({ y: 0, height: 0 });
    const overMenuSV = useSharedValue(false);
    const isDragging = useSharedValue(false);

    // Über-BuildMenu-Erkennung
    useAnimatedReaction(
        () => ({
            y: translationY.value,
            dragging: isDragging.value,
            build: buildMode,
            menuY: buildMenuLayout.value.y,
            menuH: buildMenuLayout.value.height,
        }),
        (curr, prev) => {
            const over =
                curr.dragging &&
                curr.build &&
                curr.y > curr.menuY &&
                curr.y < curr.menuY + curr.menuH;
            overMenuSV.value = over;
            if (over !== prev?.over) {
                runOnJS(setOverBuildMenu)(over);
            }
            return { over };
        }
    );

    // Gemeinsame End-Logik für beide Gesten
    const commonOnEnd = (e: any) => {
        'worklet';
        let dropped = false;
        const layout = towerLayout.value;
        const totalH = floorsCount * FLOOR_HEIGHT;
        const relX = e.absoluteX - layout.x;
        const relY = e.absoluteY - layout.y;

        // 1) Rückgabe ins Inventar?
        if (buildMode && overMenuSV.value && draggingItem) {
            runOnJS(onReturnToInventory)(draggingItem);
            // Reset-Position
            translationX.value = initialOrigin.value.x + offset.value.x;
            translationY.value = initialOrigin.value.y + offset.value.y;
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
            isDragging.value = false;
            return;
        }

        // 2) Drop innerhalb Turm?
        const inside =
            relX >= 0 &&
            relX <= layout.width &&
            relY >= 0 &&
            relY < totalH;
        if (inside && draggingItem) {
            const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
            if (floorIdx >= 0 && floorIdx < floorsCount) {
                const cellW = layout.width / 10;
                const cellH = FLOOR_HEIGHT / 10;
                const innerY = relY - floorIdx * FLOOR_HEIGHT;
                const cellX = Math.floor(relX / cellW);
                const cellY = Math.floor(innerY / cellH);
                const w = draggingItem.furniture_templates.width;
                const h = draggingItem.furniture_templates.height;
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
                        translationX.value = layout.x + cellX * cellW + offset.value.x;
                        translationY.value =
                            layout.y + floorIdx * FLOOR_HEIGHT + cellY * cellH + offset.value.y;
                        runOnJS(onPlace)(draggingItem, floorIdx, cellX, cellY);
                    }
                }
            }
        }

        // 3) zurücksetzen, falls nicht gedropped
        if (!dropped) {
            translationX.value = initialOrigin.value.x + offset.value.x;
            translationY.value = initialOrigin.value.y + offset.value.y;
            runOnJS(setDraggingItem)(null);
            runOnJS(setHoverPos)(null);
        }
        isDragging.value = false;
    };

    // 1) Geste für Inventar-Items
    const createGestureForItem = (item: InventoryItemType) => {
        const w = item.furniture_templates.width;
        const h = item.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(200)
            .onStart((e) => {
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
                runOnJS(setDraggingItem)(item);
            });

        const pan = Gesture.Pan()
            .onUpdate((e) => {
                'worklet';
                if (!isDragging.value) return;
                const layout = towerLayout.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;
                const totalH = floorsCount * FLOOR_HEIGHT;
                let hover: HoverState = null;
                if (
                    relX >= 0 &&
                    relX <= layout.width &&
                    relY >= 0 &&
                    relY <= totalH
                ) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    const cellW = layout.width / 10;
                    const cellH = FLOOR_HEIGHT / 10;
                    const innerY = relY - floorIdx * FLOOR_HEIGHT;
                    const cellX = Math.floor(relX / cellW);
                    const cellY = Math.floor(innerY / cellH);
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
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            })
            .onEnd(commonOnEnd);

        return Gesture.Simultaneous(longPress, pan);
    };

    // 2) Geste für bereits platzierte Items
    const createGestureForPlaced = (pi: PlacedItem) => {
        const w = pi.furniture_templates.width;
        const h = pi.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(200)
            .onStart((e) => {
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
            .onUpdate((e) => {
                'worklet';
                if (!isDragging.value) return;
                const layout = towerLayout.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;
                const totalH = floorsCount * FLOOR_HEIGHT;
                let hover: HoverState = null;
                if (
                    relX >= 0 &&
                    relX <= layout.width &&
                    relY >= 0 &&
                    relY <= totalH
                ) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    const cellW = layout.width / 10;
                    const cellH = FLOOR_HEIGHT / 10;
                    const innerY = relY - floorIdx * FLOOR_HEIGHT;
                    const cellX = Math.floor(relX / cellW);
                    const cellY = Math.floor(innerY / cellH);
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
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            })
            .onEnd(commonOnEnd);

        return Gesture.Simultaneous(longPress, pan);
    };

    // Stil für das schwebende Vorschaubild
    const dragStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translationX.value - offset.value.x,
        top: translationY.value - offset.value.y,
        width: dragSize.value.width,
        height: dragSize.value.height,
        zIndex: 1000,
    }));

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