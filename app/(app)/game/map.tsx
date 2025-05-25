// app/(app)/game/map.tsx
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FAB } from 'react-native-paper';
import { supabase } from '../../../src/utils/supabase';
import { Tower } from '../../../src/models/Tower';
import ContextualFab from "../../../src/components/Navigation/ContextualFab";

export default function MapScreen() {
    const [towers, setTowers] = useState<Tower[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        (async () => {
            const { data, error } = await supabase
                .from<Tower>('towers')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) {
                console.error('MapScreen Supabase error:', error);
            } else {
                setTowers(data);
            }
            setLoading(false);
        })();
    }, []);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
                <Text>Lade Map…</Text>
            </View>
        );
    }

    const { width, height } = Dimensions.get('window');

    const emojiForType = (type: string) => {
        switch (type) {
            case 'todoTower':
                return '🗼';
            case 'nutritionTower':
                return '🥗';
            case 'mentalHealthTower':
                return '🧠';
            default:
                return '❓';
        }
    };

    return (
        <View style={styles.screen}>
            {towers.map((t) => (
                <TouchableOpacity
                    key={t.id}
                    style={[
                        styles.pin,
                        {
                            left: (t.pos_x / 100) * width - 24,
                            top: (t.pos_y / 100) * height - 24,
                        },
                    ]}
                    onPress={() => router.push(`/game/${t.id}?from=map&towerType=${t.type}`)}
                >
                    <Text style={styles.emoji}>{emojiForType(t.type)}</Text>
                    <Text style={styles.pinText}>{t.name}</Text>
                </TouchableOpacity>
            ))}
           <ContextualFab/>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#def',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    pin: {
        position: 'absolute',
        alignItems: 'center',
        width: 48,
    },
    emoji: {
        fontSize: 32,
        textAlign: 'center',
    },
    pinText: {
        fontSize: 12,
        color: '#004',
        textAlign: 'center',
        marginTop: 2,
    },
    fab: {
        position: 'absolute',
        bottom: 16,
        right: 16,
        backgroundColor: '#48f',
    },
});
