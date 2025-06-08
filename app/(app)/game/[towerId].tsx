// src/screens/game/[towerId]/index.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
    View,
    Text,
    ActivityIndicator,
    StyleSheet,
    ScrollView,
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
    useAnimatedStyle,
    useAnimatedScrollHandler,
    withSpring,
    runOnJS,
} from 'react-native-reanimated';

// einmalige Erstellung
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

type PlacedItem = InventoryItemType & {
    floorId: string;
    pos_x: number;
    pos_y: number;
};

// für Hover-Position
type HoverPosition = {
    floorIdx: number;
    cellX: number;
    cellY: number;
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
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    const [invLoading, setInvLoading] = useState(true);
    const [invError, setInvError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) {
            setInvError('Kein Benutzer angemeldet.');
            setInvLoading(false);
            return;
        }
        (async () => {
            setInvLoading(true);
            const { data, error: fetchError } = await supabase
                .from<InventoryItemType>('inventory')
                .select(`id, furniture_id, furniture_templates (
          name, position_type, width, height
        )`)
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

    // Drag & Drop State
    const [draggingItem, setDraggingItem] = useState<InventoryItemType | null>(null);
    const [dragSize, setDragSize] = useState({ width: 0, height: 0 });
    const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
    // neu: Hover-Position
    const [hoverPos, setHoverPos] = useState<HoverPosition>(null);

    // Shared Values
    const offset = useSharedValue({ x: 0, y: 0 });
    const initialOrigin = useSharedValue({ x: 0, y: 0 });
    const translationX = useSharedValue(0);
    const translationY = useSharedValue(0);
    const towerLayoutShared = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
    const floorCountShared = useSharedValue(0);
    const isDragging = useSharedValue(false);

    // Scroll-Offset
    const scrollOffsetY = useSharedValue(0);
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            scrollOffsetY.value = e.contentOffset.y;
        },
    });

    const towerRef = useRef<View>(null);

    useEffect(() => {
        floorCountShared.value = displayedFloors.length;
    }, [displayedFloors.length]);

    const onPlace = (floorIdx: number, cellX: number, cellY: number) => {
        const item = draggingItem!;
        const floor = displayedFloors[floorIdx];
        setInventory((prev) => prev.filter((i) => i.id !== item.id));
        setPlacedItems((prev) => [
            ...prev,
            { ...item, floorId: floor.id, pos_x: cellX, pos_y: cellY },
        ]);
        setDraggingItem(null);
        setHoverPos(null);       // Hover nach Drop zurücksetzen
    };

    const createGestureForItem = (item: InventoryItemType) => {
        const unitW = item.furniture_templates.width;
        const unitH = item.furniture_templates.height;

        const longPress = Gesture.LongPress()
            .minDuration(200)
            .onStart((e) => {
                'worklet';
                isDragging.value = true;
                const layout = towerLayoutShared.value;
                const cellW = layout.width / 10;
                const cellH = FLOOR_HEIGHT / 10;
                runOnJS(setDragSize)({ width: unitW * cellW, height: unitH * cellH });
                runOnJS(setDraggingItem)(item);
                offset.value = { x: e.x, y: e.y };
                initialOrigin.value = {
                    x: e.absoluteX - e.x,
                    y: e.absoluteY - e.y,
                };
                translationX.value = e.absoluteX;
                translationY.value = e.absoluteY;
            });

        const pan = Gesture.Pan()
            .onUpdate((e) => {
                'worklet';
                if (!isDragging.value) return;
                const layout = towerLayoutShared.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY + scrollOffsetY.value - layout.y;
                const totalH = floorCountShared.value * FLOOR_HEIGHT;

                // berechnen und setzen von hoverPos
                if (
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY <= totalH
                ) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    const cellW = layout.width / 10;
                    const innerY = relY - floorIdx * FLOOR_HEIGHT;
                    const cellH = FLOOR_HEIGHT / 10;
                    const cellX = Math.floor(relX / cellW);
                    const cellY = Math.floor(innerY / cellH);

                    if (
                        cellX >= 0 &&
                        cellX + unitW <= 10 &&
                        cellY >= 0 &&
                        cellY + unitH <= 10
                    ) {
                        // gültige Hover-Zelle
                        runOnJS(setHoverPos)({ floorIdx, cellX, cellY });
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
                if (!isDragging.value) return;
                const layout = towerLayoutShared.value;
                const relX = e.absoluteX - layout.x;
                const relY = e.absoluteY + scrollOffsetY.value - layout.y;
                const totalH = floorCountShared.value * FLOOR_HEIGHT;
                let dropped = false;

                if (
                    relX >= 0 && relX <= layout.width &&
                    relY >= 0 && relY <= totalH
                ) {
                    const floorIdx = Math.floor(relY / FLOOR_HEIGHT);
                    const cellW = layout.width / 10;
                    const innerY = relY - floorIdx * FLOOR_HEIGHT;
                    const cellH = FLOOR_HEIGHT / 10;
                    const cellX = Math.floor(relX / cellW);
                    const cellY = Math.floor(innerY / cellH);

                    if (
                        cellX >= 0 &&
                        cellX + unitW <= 10 &&
                        cellY >= 0 &&
                        cellY + unitH <= 10
                    ) {
                        dropped = true;
                        const finalX = layout.x + cellX * cellW;
                        const finalY =
                            layout.y + floorIdx * FLOOR_HEIGHT + cellY * cellH;

                        translationX.value = withSpring(
                            finalX + offset.value.x
                        );
                        translationY.value = withSpring(
                            finalY + offset.value.y - scrollOffsetY.value,
                            undefined,
                            () => runOnJS(onPlace)(floorIdx, cellX, cellY)
                        );
                    }
                }

                if (!dropped) {
                    translationX.value = withSpring(
                        initialOrigin.value.x + offset.value.x,
                        undefined,
                        () => runOnJS(setDraggingItem)(null)
                    );
                    translationY.value = withSpring(
                        initialOrigin.value.y + offset.value.y
                    );
                }

                isDragging.value = false;
                runOnJS(setHoverPos)(null);  // Hover nach Ende löschen
            });

        return Gesture.Simultaneous(longPress, pan);
    };

    const dragStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: translationX.value - offset.value.x,
        top: translationY.value - offset.value.y,
        width: dragSize.width,
        height: dragSize.height,
        zIndex: 1000,
    }));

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
                onScroll={scrollHandler}
                scrollEventThrottle={16}
            >
                <View
                    ref={towerRef}
                    onLayout={() => {
                        towerRef.current?.measureInWindow((x, y, width, height) => {
                            towerLayoutShared.value = { x, y, width, height };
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
                            placedItems={placedItems.filter((pi) => pi.floorId === fl.id)}
                            // neu:
                            hoverPos={hoverPos && hoverPos.floorIdx === idx ? hoverPos : null}
                            hoverSize={draggingItem ? {
                                w: draggingItem.furniture_templates.width,
                                h: draggingItem.furniture_templates.height
                            } : null}
                            onCreateGesture={createGestureForItem}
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
                onPress={() => setBuildMode((p) => !p)}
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

            {buildMode && (
                <BuildMenu items={inventory} onCreateGesture={createGestureForItem} />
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
