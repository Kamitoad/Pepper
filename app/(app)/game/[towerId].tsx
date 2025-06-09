// src/screens/game/[towerId]/TowerScreen.tsx
import React, { useMemo, useRef, useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { FAB } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {useFloorOps} from "../../../src/hooks/useFloorOps";

import { useAuth } from '../../../src/services/Auth';
import { useTowerData } from '../../../src/hooks/useTowerData';
import { useInventory } from '../../../src/hooks/useInventory';
import { useFurnitureOps } from '../../../src/hooks/useFurnitureOps';
import { useOccupiedGrid } from '../../../src/hooks/useOccupiedGrid';
import { useDragAndDrop, PlacedItem } from '../../../src/hooks/useDragAndDrop';

import BuildMenu, { InventoryItemType } from '../../../src/components/game/BuildMenu';
import { Floor } from '../../../src/components/game/floor';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';
import { gameStyles, TOWER_WIDTH, FLOOR_HEIGHT, GROUND_HEIGHT } from '../../../src/styles/gameStyles';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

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
        refetch,
    } = useTowerData(towerId, userId );
    const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

    const { addFloor, loading: floorBuyLoading, error: floorBuyError } =
        useFloorOps(userId, towerId, tower?.type, refetch); // refetch aus useTowerData

    // Inventory
    const allowedType = tower?.type.replace('Tower', 'Floor');
    const {
        inventory,
        setInventory,
        loading: invLoading,
        error: invError,
    } = useInventory(userId, allowedType);

    const { placeFromInventory, moveExisting, removeToInventory, placedItems, setPlacedItems } =
        useFurnitureOps(userId);

    // Per-Item Loading-State
    const [loadingItems, setLoadingItems] = useState<string[]>([]);

    // Occupied Grid für Collision-Check
    const occupiedGrid = useOccupiedGrid(displayedFloors, placedItems);

    // Build-Mode
    const [buildMode, setBuildMode] = useState(false);

    // Layout-Refs
    const towerRef = useRef<View>(null);
    const buildMenuRef = useRef<View>(null);

    useEffect(() => {
        if (!towerLoading && !invLoading) {
            const initial = floors.flatMap(fl =>
                fl.user_furniture.map(u => ({
                    id:                  u.id,
                    floorId:             fl.id,
                    furniture_id:        u.templateid,
                    pos_x:               u.pos_x,
                    pos_y:               u.pos_y,
                    furniture_templates: u.furniture_templates,
                }))
            );
            setPlacedItems(initial);
        }
    }, [towerLoading, invLoading, floors]);

    const handlePlace = async (item, floorIdx, cellX, cellY) => {
        setLoadingItems(li => [...li, item.id]);
        try {
            const floorId = displayedFloors[floorIdx].id;
            if ('floorId' in item) {
                await moveExisting(item, floorId, cellX, cellY);
            } else {
                await placeFromInventory(item, floorId, cellX, cellY);
                // erst jetzt sicher aus Inventory entfernen
                setInventory(inv => inv.filter(i => i.id !== item.id));
            }
        } finally {
            setLoadingItems(li => li.filter(x => x !== item.id));
        }
    };

    const handleReturn = async (item: PlacedItem) => {
        setLoadingItems(li => [...li, item.id]);
        try {
            const newInv = await removeToInventory(item);
            // jetzt erst ins Inventory schieben
            setInventory(inv => [newInv, ...inv.filter(i => i.id !== item.id)]);
        } finally {
            setLoadingItems(li => li.filter(x => x !== item.id));
        }
    };

    // Drag-&-Drop Hook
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
        handleReturn
    );

    // Initial-Messung
    useEffect(() => {
        towerRef.current?.measureInWindow((x, y, w, h) => {
            towerLayout.value = { x, y, width: w, height: h };
        });
    }, [towerLayout]);

    // Lade- und Fehler-UI (nur Grunddaten)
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
                <Text style={gameStyles.error}>{invError}</Text>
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
                    style={{
                        width: TOWER_WIDTH,
                        height: FLOOR_HEIGHT,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <FAB
                        icon="plus"
                        style={styles.newFloorFab}
                        loading={floorBuyLoading}
                        onPress={async () => {
                            try {
                                const topLevel = floors[floors.length - 1]?.level ?? 0;
                                await addFloor(topLevel + 1);
                                // Scroll ein Stück nach oben, damit man die neue Etage sieht
                                towerRef.current?.scrollTo({ y: 0, animated: true });
                            } catch (e) {
                                alert(e.message);  // simple Fehlermeldung
                            }
                        }}
                    />
                </View>  

                <View
                    ref={towerRef}
                    onLayout={() =>
                        towerRef.current?.measureInWindow((x, y, w, h) => {
                            towerLayout.value = { x, y, width: w, height: h };
                        })
                    }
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
                            hoverSize={
                                draggingItem
                                    ? { w: draggingItem.furniture_templates.width, h: draggingItem.furniture_templates.height }
                                    : null
                            }
                            loadingItemIds={loadingItems}
                            onCreateGesture={createGestureForItem}
                            onPlaceGesture={createGestureForPlaced}
                        />
                    ))}

                    <View style={[gameStyles.ground, { width: TOWER_WIDTH + 20, height: GROUND_HEIGHT }]}>
                        <Text style={gameStyles.groundText}>🌍 Boden</Text>
                    </View>
                </View>
            </AnimatedScrollView>

            <FAB icon={buildMode ? 'eye-outline' : 'hammer'} style={styles.buildFab} onPress={() => setBuildMode(b => !b)} />
            <FAB
                icon="plus"
                style={styles.addFab}
                onPress={() => router.push({ pathname: '/game/buyMenu', params: { tower: JSON.stringify(tower) } })}
            />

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
    buildBorder: { borderWidth: 4, borderColor: 'red' },
    buildFab: { position: 'absolute', right: '4%', bottom: '18%', zIndex: 3 },
    addFab: { position: 'absolute', right: '4%', bottom: '11%' },
    preview: {
        flex: 1,
        backgroundColor: 'rgba(255,0,0,0.2)',
        borderWidth: 1,
        borderColor: '#f00',
        justifyContent: 'center',
        alignItems: 'center',
    },
    newFloorFab: {
        backgroundColor: '#4caf50', // grün
    },
});
