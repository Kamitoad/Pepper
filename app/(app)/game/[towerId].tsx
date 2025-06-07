// src/screens/game/[towerId]/index.tsx

import React, { useState, useMemo, useEffect } from 'react';
import {
    View,
    Text,
    ActivityIndicator,
    ScrollView,
    StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FAB } from 'react-native-paper';
import { useAuth } from '../../../src/services/Auth';
import { useTowerData } from '../../../src/hooks/useTowerData';
import BuildMenu from "../../../src/components/game/buildMenu";
import {InventoryItemType} from "../../../src/components/game/dragContext";
import { Floor} from "../../../src/components/game/floor";
import {
    gameStyles,
    TOWER_WIDTH,
    FLOOR_HEIGHT,
    GROUND_HEIGHT,
} from '../../../src/styles/gameStyles';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';
import { supabase } from '../../../src/utils/supabase';

export default function TowerScreen() {
    const router = useRouter();
    const { towerId, currencyId } = useLocalSearchParams<{
        towerId: string;
        currencyId: string;
    }>();
    const { session } = useAuth();
    const userId = session?.user.id;

    // Tower-Daten
    const { tower, floors, loading, error } = useTowerData(towerId, userId);
    const displayedFloors = useMemo(() => [...floors].reverse(), [floors]);

    // Build-Mode
    const [buildMode, setBuildMode] = useState(false);

    // Inventory für das Baumenü
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    const [invLoading, setInvLoading] = useState(true);
    const [invError, setInvError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) {
            setInvError('Kein Benutzer angemeldet.');
            setInvLoading(false);
            return;
        }
        const fetchInventory = async () => {
            setInvLoading(true);
            const { data, error: fetchError } = await supabase
                .from<InventoryItemType>('inventory')
                .select(
                    `id, furniture_id, furniture_templates ( name, position_type, width, height )`
                )
                .eq('profile_id', userId);
            if (fetchError) {
                setInvError(fetchError.message);
                setInventory([]);
            } else {
                setInventory(data || []);
            }
            setInvLoading(false);
        };
        fetchInventory();
    }, [userId]);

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

    const bottomPercent = '11%';
    const buildFabBottom = '18%';

    return (
        <View style={[gameStyles.container, buildMode && styles.buildBorder]}>
            {/* Währung */}
            <View style={styles.topRow}>
                <CurrencyDisplay currencyId={Number(currencyId)} />
            </View>

            {/* Turmansicht */}
            <ScrollView
                style={gameStyles.scroll}
                contentContainerStyle={gameStyles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                <View style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}>
                    {displayedFloors.map((fl) => (
                        <Floor
                            key={fl.id}
                            floor={fl}
                            width={TOWER_WIDTH}
                            height={FLOOR_HEIGHT}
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
            </ScrollView>

            {/* Build-Mode Toggle */}
            <FAB
                icon={buildMode ? 'eye-outline' : 'hammer'}
                style={[styles.buildModeFab, { bottom: buildFabBottom }]}
                onPress={() => setBuildMode((prev) => !prev)}
            />

            {/* KAUF-FAB */}
            <FAB
                icon="plus"
                style={{ position: 'absolute', right: '4%', bottom: bottomPercent }}
                onPress={() =>
                    router.push({
                        pathname: '/game/buyMenu',
                        params: { tower: JSON.stringify(tower) },
                    })
                }
            />

            {/* Baumenü nur im Build-Mode */}
            {buildMode && <BuildMenu items={inventory} />}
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
});
