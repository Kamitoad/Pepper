// src/screens/game/[towerId]/index.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
    View,
    Text,
    ActivityIndicator,
    StyleSheet,
    ScrollView, Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FAB } from 'react-native-paper';
import { useAuth } from '../../../src/services/Auth';
import { useTowerData } from '../../../src/hooks/useTowerData';
import BuildMenu, { InventoryItemType } from '../../../src/components/game/BuildMenu';
import { Floor } from '../../../src/components/game/floor';
import {
    gameStyles,
    TOWER_WIDTH,
    FLOOR_HEIGHT,
    GROUND_HEIGHT,
} from '../../../src/styles/gameStyles';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';
import { supabase } from '../../../src/utils/supabase';

import { Gesture } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedStyle,
    useAnimatedScrollHandler,
    withSpring,
    runOnJS,
} from 'react-native-reanimated';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

export type PlacedItem = InventoryItemType & {
    floorId: string;
    pos_x: number;
    pos_y: number;
};

type HoverState = {
    floorIdx: number;
    cellX: number;
    cellY: number;
    valid: boolean;
} | null;

export default function TowerScreen() {
    const router = useRouter();
    const { towerId, currencyId } = useLocalSearchParams<{
        towerId: string;
        currencyId: string;
    }>();
    const { session } = useAuth();
    const userId = session?.user.id;

    const { tower, floors, loading, error } = useTowerData(towerId, userId);
    const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

    const [buildMode, setBuildMode] = useState(false);
    const onToggleBuildMode = () => {
        if (buildMode) {
            // verlasse Build-Mode → sync starten
            syncPendingOps();
        }
        setBuildMode(b => !b);
    };
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    const [invLoading, setInvLoading] = useState(true);
    const [invError, setInvError] = useState<string | null>(null);
    const [overBuildMenu, setOverBuildMenu] = useState(false);
    const buildMenuLayout = useSharedValue({ y: 0, height: 0 });
    const buildMenuRef = useRef<View>(null);
    const overMenuSV = useSharedValue(false);
    const [pendingOps, setPendingOps] = useState<FurnitureOp[]>([]);
    const [syncing, setSyncing] = useState(false);
    const [syncError, setSyncError] = useState<string | null>(null);
    const [nextTempId, setNextTempId] = useState(1);





    // Drag & Drop State
    const [draggingItem, setDraggingItem] = useState<InventoryItemType | PlacedItem | null>(null);
    const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
    const [hoverPos, setHoverPos] = useState<HoverState>(null);

    // Shared Values für Animation & Layout
    const offset = useSharedValue({ x: 0, y: 0 });
    const initialOrigin = useSharedValue({ x: 0, y: 0 });
    const translationX = useSharedValue(0);
    const translationY = useSharedValue(0);
    const dragSize = useSharedValue({ width: 0, height: 0 });

    const towerLayout = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
    const floorCount = useSharedValue(0);
    const isDragging = useSharedValue(false);

    type FurnitureOp =
        | {
        type: 'place';
        tempId: string;
        floorId: string;
        templateId: string;
        pos_x: number;
        pos_y: number;
    }
        | { type: 'remove'; recordId: string };

    // Occupied-Grid [etage][zeile][spalte]
    const occupied = useSharedValue<boolean[][][]>([]);

    const syncPendingOps = async () => {
        if (pendingOps.length === 0) return;
        setSyncing(true);
        setSyncError(null);

        try {
            // === Inserts ===
            const placeOps = pendingOps.filter(
                (o): o is Extract<FurnitureOp, { type: 'place' }> => o.type === 'place'
            );
            if (placeOps.length) {
                const { data: inserted, error: insertErr } = await supabase
                    .from('user_furniture')
                    .insert(
                        placeOps.map(op => ({
                            floorid:         op.floorId,
                            profile_id:      userId,
                            templateid:      op.templateId,
                            pos_x:           op.pos_x,
                            pos_y:           op.pos_y,
                            client_temp_id:  op.tempId,       // optionales Meta-Feld
                        }))
                    )
                    .select('uuid, client_temp_id');
                if (insertErr) throw insertErr;

                // echte IDs zurückmappen
                inserted.forEach(row => {
                    setPlacedItems(prev =>
                        prev.map(pi =>
                            // @ts-ignore
                            pi.tempId === row.client_temp_id ? { ...pi, id: row.uuid } : pi
                        )
                    );
                });
            }

            // === Deletes ===
            const removeOps = pendingOps.filter(
                (o): o is Extract<FurnitureOp, { type: 'remove' }> => o.type === 'remove'
            );
            if (removeOps.length) {
                const { error: delErr } = await supabase
                    .from('user_furniture')
                    .delete()
                    .in('uuid', removeOps.map(o => o.recordId));
                if (delErr) throw delErr;
            }

            // alles gut → Queue leeren
            setPendingOps([]);
        } catch (err: any) {
            console.error('Sync-Fehler:', err.message);
            setSyncError(err.message);
        } finally {
            setSyncing(false);
        }
    };


    const towerRef = useRef<View>(null);
    const onReturnToInventory = (
        item: InventoryItemType | (PlacedItem & { tempId?: string })
    ) => {
        // wenn’s ein gerade erst platziertes Item (tempId) ist:
        if ('tempId' in item && item.tempId) {
            setPendingOps(prev =>
                prev.filter(op => !(op.type === 'place' && op.tempId === item.tempId))
            );
        }
        // sonst: bereits persistent → delete-Op enqueuen
        else {
            setPendingOps(prev => [
                ...prev,
                { type: 'remove', recordId: item.id },
            ]);
        }
        // 1) Falls es ein bereits platziertes Item war, entferne es aus placedItems
        if ('floorId' in item) {
            removePlaced(item.id);
        }

        // 2) Baue das InventoryItem-Objekt (auch bei PlacedItem)
        const invItem: InventoryItemType = {
            id: item.id,
            furniture_id: item.furniture_id,
            furniture_templates: item.furniture_templates,
        };

        // 3) Entferne alle existierenden Einträge mit dieser id und füge das Item ganz oben an
        setInventory(prev => [
            invItem,
            ...prev.filter(i => i.id !== invItem.id),
        ]);
    };

    // nach dem Setup der shared values:
    useAnimatedReaction(
        () => ({
            y: translationY.value,
            dragging: isDragging.value,
            buildMode: buildMode,
            menuY: buildMenuLayout.value.y,
            menuH: buildMenuLayout.value.height,
        }),
        (curr, prev) => {
            const over =
                curr.dragging &&
                curr.buildMode &&
                curr.y > curr.menuY &&
                curr.y < curr.menuY + curr.menuH;

            // SharedValue aktualisieren
            overMenuSV.value = over;

            if (over !== prev?.over) {
                runOnJS(setOverBuildMenu)(over);
            }
            return { over };
        },
        [translationY, isDragging, buildMode]
    );
    // Inventar laden
    useEffect(() => {
        if (!userId) return;
        (async () => {
            setInvLoading(true);
            const { data, error: fetchError } = await supabase
                .from<InventoryItemType>('inventory')
                .select(`id, furniture_id, furniture_templates ( name, position_type, width, height )`)
                .eq('profile_id', userId);
            if (fetchError) {
                setInvError(fetchError.message);
                setInventory([]);
            } else {
                setInventory(data || []);
            }
            setInvLoading(false);
        })();
    }, [userId]);

    // Anzahl Etagen aktualisieren
    useEffect(() => {
        floorCount.value = displayedFloors.length;
    }, [displayedFloors.length]);

    // Occupied-Grid neu berechnen
    useEffect(() => {
        const F = displayedFloors.length;
        const grid3d = Array.from({ length: F }, () =>
            Array.from({ length: 10 }, () => Array(10).fill(false))
        );

        // Backend-Möbel
        displayedFloors.forEach((fl, fIdx) => {
            fl.user_furniture.forEach((u: any) => {
                const w = u.furniture_templates.width, h = u.furniture_templates.height;
                for (let dy = 0; dy < h; dy++) {
                    for (let dx = 0; dx < w; dx++) {
                        const x = u.pos_x + dx, y = u.pos_y + dy;
                        if (x >= 0 && x < 10 && y >= 0 && y < 10) {
                            grid3d[fIdx][y][x] = true;
                        }
                    }
                }
            });
        });

        // Lokal platzierte Möbel
        placedItems.forEach(pi => {
            const fIdx = displayedFloors.findIndex(f => f.id === pi.floorId);
            if (fIdx !== -1) {
                const w = pi.furniture_templates.width, h = pi.furniture_templates.height;
                for (let dy = 0; dy < h; dy++) {
                    for (let dx = 0; dx < w; dx++) {
                        const x = pi.pos_x + dx, y = pi.pos_y + dy;
                        if (x >= 0 && x < 10 && y >= 0 && y < 10) {
                            grid3d[fIdx][y][x] = true;
                        }
                    }
                }
            }
        });

        occupied.value = grid3d;
    }, [displayedFloors, placedItems]);

    // Helpers
    const removePlaced = (id: string) => {
        setPlacedItems(prev => prev.filter(pi => pi.id !== id));
    };
    const addPlaced = (pi: PlacedItem) => {
        setPlacedItems(prev => [...prev, pi]);
    };

    // Gemeinsame onPlace-Logik
    const onPlace = (floorIdx: number, cellX: number, cellY: number) => {
        if (!draggingItem) return;
        const item = draggingItem as InventoryItemType | PlacedItem;
        const floorId = displayedFloors[floorIdx].id;
        const tempId = nextTempId;
        setNextTempId(tempId + 1);
        // — Dein bestehender UI-Update:
        if ('floorId' in item) {
            addPlaced({
                ...item,
                floorId,
                pos_x: cellX,
                pos_y: cellY,
            });
        } else {
            setInventory(prev => prev.filter(i => i.id !== item.id));
            addPlaced({
                ...item,
                floorId,
                pos_x: cellX,
                pos_y: cellY,
            });
        }
        setDraggingItem(null);
        setHoverPos(null);

        // — Neu: Operation in die Queue packen
        setPendingOps(prev => [
            ...prev,
            {
                type: 'place',
                tempId,
                floorId,
                templateId: item.furniture_id,
                pos_x: cellX,
                pos_y: cellY,
            },
        ]);
    };

    // 1) Inventory-Gesture
    const createGestureForItem = (item: InventoryItemType) => {
        const w = item.furniture_templates.width, h = item.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(200)
            .onStart(e => {
                'worklet';
                isDragging.value = true;
                const layout = towerLayout.value;
                const cellW = layout.width / 10, cellH = FLOOR_HEIGHT / 10;
                dragSize.value = { width: w * cellW, height: h * cellH };
                runOnJS(setDraggingItem)(item);
                offset.value = { x: e.x, y: e.y };
                initialOrigin.value = { x: e.absoluteX - e.x, y: e.absoluteY - e.y };
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            });

        const pan = Gesture.Pan()
            .onUpdate(e => {
                'worklet';
                if (!isDragging.value) return;
                const layout = towerLayout.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;
                const totalH = floorCount.value * FLOOR_HEIGHT;

                if (
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY <= totalH
                ) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    const cellW = layout.width / 10, cellH = FLOOR_HEIGHT / 10;
                    const innerY = relY - floorIdx * FLOOR_HEIGHT;
                    const cellX = Math.floor(relX / cellW), cellY = Math.floor(innerY / cellH);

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
                                    free = false; break;
                                }
                            }
                        }
                        runOnJS(setHoverPos)({ floorIdx, cellX, cellY, valid: free });
                    } else {
                        runOnJS(setHoverPos)(null);
                    }
                } else {
                    runOnJS(setHoverPos)(null);
                }

                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            })
            .onEnd((e) => {
                'worklet';
                let dropped = false;

                const layout = towerLayout.value;
                const totalH = floorCount.value * FLOOR_HEIGHT;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;

                // 1) Rückgabe-Check: Über Baumenü abgelegt?
                if (buildMode && overMenuSV.value) {
                    runOnJS(onReturnToInventory)(draggingItem!);

                    // sofortiges Zurück auf Ursprungsposition
                    translationX.value = initialOrigin.value.x + offset.value.x;
                    translationY.value = initialOrigin.value.y + offset.value.y;

                    runOnJS(setDraggingItem)(null);
                    runOnJS(setHoverPos)(null);
                    isDragging.value = false;
                    return;
                }

                // 2) liegt Drop innerhalb Turm?
                const inside =
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY < totalH; // < totalH, nicht <=

                if (inside) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    // Safety-Check
                    if (floorIdx >= 0 && floorIdx < occupied.value.length) {
                        const cellW = layout.width / 10;
                        const cellH = FLOOR_HEIGHT / 10;
                        const innerY = relY - floorIdx * FLOOR_HEIGHT;
                        const cellX = Math.floor(relX / cellW);
                        const cellY = Math.floor(innerY / cellH);

                        // Platzierungsbereich validieren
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
                            // 3) Platzieren, wenn frei
                            if (free) {
                                dropped = true;
                                translationX.value = layout.x + cellX * cellW + offset.value.x;
                                translationY.value = layout.y + floorIdx * FLOOR_HEIGHT + cellY * cellH + offset.value.y;
                                runOnJS(onPlace)(floorIdx, cellX, cellY);
                            }
                        }
                    }
                }

                // 4) Rücksetzen, wenn nicht gedropped
                if (!dropped) {
                    translationX.value = initialOrigin.value.x + offset.value.x;
                    translationY.value = initialOrigin.value.y + offset.value.y;
                    runOnJS(setDraggingItem)(null);
                    runOnJS(setHoverPos)(null);
                }

                isDragging.value = false;
            });



        return Gesture.Simultaneous(longPress, pan);
    };

    // 2) Move-Gesture für bereits platzierte Items
    const createGestureForPlaced = (pi: PlacedItem) => {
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
                // removePlaced wird jetzt erst im onEnd aufgerufen
            });

        const pan = Gesture.Pan()
            .onUpdate(e => {
                'worklet';
                if (!isDragging.value) return;
                const layout = towerLayout.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;
                const totalH = floorCount.value * FLOOR_HEIGHT;

                if (
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY <= totalH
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
                        runOnJS(setHoverPos)({ floorIdx, cellX, cellY, valid: free });
                    } else {
                        runOnJS(setHoverPos)(null);
                    }
                } else {
                    runOnJS(setHoverPos)(null);
                }

                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            })
            .onEnd((e) => {
                'worklet';
                let dropped = false;

                const layout = towerLayout.value;
                const totalH = floorCount.value * FLOOR_HEIGHT;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY - layout.y;

                // 1) Rückgabe ins Inventar?
                if (buildMode && overMenuSV.value) {
                    runOnJS(onReturnToInventory)(pi);

                    translationX.value = initialOrigin.value.x + offset.value.x;
                    translationY.value = initialOrigin.value.y + offset.value.y;
                    runOnJS(setDraggingItem)(null);
                    runOnJS(setHoverPos)(null);
                    isDragging.value = false;
                    return;
                }

                // 2) Drop innerhalb Turm?
                const inside =
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY < totalH;

                if (inside) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    if (floorIdx >= 0 && floorIdx < occupied.value.length) {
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
                            // 3) Neu platzieren
                            if (free) {
                                dropped = true;
                                runOnJS(removePlaced)(pi.id);
                                runOnJS(onPlace)(floorIdx, cellX, cellY);
                                translationX.value = layout.x + cellX * cellW + offset.value.x;
                                translationY.value = layout.y + floorIdx * FLOOR_HEIGHT + cellY * cellH + offset.value.y;
                            }
                        }
                    }
                }

                // 4) Zurück auf Ursprung, wenn nicht platziert
                if (!dropped) {
                    translationX.value = initialOrigin.value.x + offset.value.x;
                    translationY.value = initialOrigin.value.y + offset.value.y;
                    runOnJS(setDraggingItem)(null);
                    runOnJS(setHoverPos)(null);
                }

                isDragging.value = false;
            });


        return Gesture.Simultaneous(longPress, pan);
    };

    // Preview-Style
    const dragStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translationX.value - offset.value.x,
        top: translationY.value - offset.value.y,
        width: dragSize.value.width,
        height: dragSize.value.height,
        zIndex: 1000,
    }));

    // === Rendering ===
    if (loading || invLoading) {
        return (
            <View style={gameStyles.center}>
                <ActivityIndicator size="large" />
                <Text>Lade Daten…</Text>
            </View>
        );
    }
    if (error || !tower) {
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
                onScroll={e => {
                    // bei jedem Scroll Layout neu messen
                    towerRef.current?.measureInWindow((x, y, width, height) => {
                        towerLayout.value = { x, y, width, height };
                    });
                }}
                scrollEventThrottle={16}
            >
                <View
                    ref={towerRef}
                    onLayout={() => {
                        towerRef.current?.measureInWindow((x, y, width, height) => {
                            towerLayout.value = { x, y, width, height };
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
                            hoverPos={hoverPos && hoverPos.floorIdx === idx ? hoverPos : null}
                            hoverSize={
                                draggingItem
                                    ? {
                                        w: draggingItem.furniture_templates.width,
                                        h: draggingItem.furniture_templates.height,
                                    }
                                    : null
                            }
                            onCreateGesture={createGestureForItem}
                            onPlaceGesture={createGestureForPlaced}
                        />
                    ))}
                    <View
                        style={[
                            gameStyles.ground,
                            { width: TOWER_WIDTH + 20, height: GROUND_HEIGHT },
                        ]}
                    >
                        <Text style={gameStyles.groundText}>🌍 Boden</Text>
                    </View>
                </View>
            </AnimatedScrollView>

            <FAB
                icon={buildMode ? 'eye-outline' : 'hammer'}
                style={[styles.buildModeFab, { bottom: '18%' }]}
                onPress={onToggleBuildMode}
            />

            <FAB
                icon="plus"
                style={{ position: 'absolute', right: '4%', bottom: '11%' }}
                onPress={() =>
                    router.push({
                        pathname: '/game/buyMenu',
                        params: { tower: JSON.stringify(tower) },
                    })
                }
            />

            {buildMode &&  <BuildMenu
                ref={buildMenuRef}
                items={inventory}
                onCreateGesture={createGestureForItem}
                returnZoneActive={overBuildMenu}
                onMenuLayout={() => {
                    // messen, sobald das Menü (wieder) layoutet wird
                    buildMenuRef.current?.measureInWindow((x, y, width, height) => {
                        buildMenuLayout.value = { y, height };
                    });
                }}
            />
            }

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
    menuWrapper: {
        position: 'absolute',
        bottom: 0,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height * 0.25,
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
    buildModeFab: {
        position: 'absolute',
        right: '4%',
        zIndex: 3,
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
