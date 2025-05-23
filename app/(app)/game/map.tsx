// app/(app)/game/map.tsx
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    StyleSheet,
    ActivityIndicator,
    Button,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/utils/supabase';
import { Tower } from '../../../src/models/Tower';

export default function MapScreen() {
    console.log('[MapScreen] Render start');
    const [towers, setTowers] = useState<Tower[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        console.log('[MapScreen] useEffect mounted');
        (async () => {
            console.log('[MapScreen] fetching towers…');
            const { data, error } = await supabase
                .from<Tower>('towers')
                .select('*')
                .order('created_at', { ascending: true });

            if (error) {
                console.error('[MapScreen] Supabase-Fehler:', error);
            } else {
                console.log('[MapScreen] towers loaded:', data);
                setTowers(data);
            }
            setLoading(false);
        })();
    }, []);

    // Debug-UI: zeigt immer an, dass wir hier sind
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
                <Text>Loading towers…</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Debug-Kopfzeile */}
            <View style={styles.debugHeader}>
                <Text style={styles.debugText}>🗺️ MapScreen</Text>
                <Text style={styles.debugText}>Towers count: {towers.length}</Text>
                <Button title="Zurück" onPress={() => router.back()} />
            </View>

            {towers.length === 0 ? (
                <View style={styles.center}>
                    <Text>Keine Towers gefunden.</Text>
                </View>
            ) : (
                towers.map((t) => {
                    const { width, height } = Dimensions.get('window');
                    return (
                        <TouchableOpacity
                            key={t.id}
                            style={[
                                styles.pin,
                                {
                                    left: (t.pos_x / 100) * width,
                                    top: (t.pos_y / 100) * height,
                                },
                            ]}
                            onPress={() => {
                                console.log(`[MapScreen] navigate to tower ${t.id}`);
                                router.push(`/game/${t.id}`);
                            }}
                        >
                            <Text style={styles.pinText}>{t.name}</Text>
                        </TouchableOpacity>
                    );
                })
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#eef' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    debugHeader: {
        padding: 10,
        backgroundColor: '#fff',
        borderBottomColor: '#aaa',
        borderBottomWidth: 1,
    },
    debugText: { fontSize: 14, fontWeight: 'bold' },
    pin: {
        position: 'absolute',
        padding: 8,
        backgroundColor: '#48f',
        borderRadius: 16,
    },
    pinText: { color: 'white', fontSize: 12 },
});
