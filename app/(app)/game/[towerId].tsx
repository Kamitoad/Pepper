import React from 'react';
import {
    View,
    Text,
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FAB } from 'react-native-paper';
import { useAuth } from '../../../src/services/Auth';

import { useTowerData } from '../../../src/hooks/useTowerData';
import { Floor } from '../../../src/components/game/floor';
import {
    gameStyles,
    TOWER_WIDTH,
    FLOOR_HEIGHT,
    GROUND_HEIGHT,
} from '../../../src/styles/gameStyles';
import ContextualFab from '../../../src/components/Navigation/ContextualFab';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';

export default function TowerScreen() {
    const router = useRouter();
    const { towerId } = useLocalSearchParams<{ towerId: string }>();
    const { currencyId } = useLocalSearchParams<{ currencyId: string }>();
    const { session } = useAuth();
    const userId = session?.user.id;

    const { tower, floors, loading, error } = useTowerData(towerId, userId);
    const displayedFloors = React.useMemo(() => [...floors].reverse(), [floors]);

    if (loading) {
        return (
            <View style={gameStyles.center}>
                <ActivityIndicator size="large" />
                <Text>Lade deinen Tower…</Text>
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

    const { height: windowHeight } = Dimensions.get('window');
    const bottomPercent = '11%'; // Platziert FAB 11 % vom unteren Bildschirmrand

    return (
        <View style={gameStyles.container}>
            {/* Anzeige der Währung oben rechts */}
            <View style={styles.topRow}>
                <CurrencyDisplay
                    currencyId={Number(currencyId)} // Konvertierung zu Zahl
                    style={{}}
                />
            </View>
            <ScrollView
                style={gameStyles.scroll}
                contentContainerStyle={gameStyles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Bäume entfernt */}

                <View style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}>
                    {displayedFloors.map(fl => (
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
            <FAB
                icon="plus"
                style={{
                    position: 'absolute',
                    right: '4%',
                    bottom: bottomPercent,
                }}
                onPress={() => {
                    router.push({
                        pathname: '/game/buyMenu',
                        params: {
                            tower: JSON.stringify(tower),
                        },
                    });
                }}
            />
            <ContextualFab />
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
});
