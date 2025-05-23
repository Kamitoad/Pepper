import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Button } from 'react-native';
import {useRouter, useLocalSearchParams} from 'expo-router';
import { supabase } from '../../../src/utils/supabase';
import { Tower } from '../../../src/models/Tower';
import { FAB } from 'react-native-paper';

export default function GameScreen() {
    const { towerId } = useLocalSearchParams();
    const [tower, setTower] = useState<Tower | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    console.log('[GameScreen] towerId:', towerId);

    useEffect(() => {
        if (!towerId) {
            console.warn('[GameScreen] Kein towerId in den Params!');
            setLoading(false);
            return;
        }
        (async () => {
            console.log(`[GameScreen] fetching tower ${towerId}…`);
            const { data, error } = await supabase
                .from<Tower>('towers')
                .select('*')
                .eq('id', towerId)
                .single();

            if (error) {
                console.error('[GameScreen] Supabase-Fehler:', error);
            } else {
                console.log('[GameScreen] tower loaded:', data);
                setTower(data);
            }
            setLoading(false);
        })();
    }, [towerId]);

    // Lade-Phase oder kein towerId
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
                <Text>Lade Tower…</Text>
            </View>
        );
    }

    if (!towerId) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>Fehler: Keine Tower-ID übergeben!</Text>
                <Button title="Zurück zur Map" onPress={() => router.back()} />
            </View>
        );
    }

    if (!tower) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>
                    Kein Tower mit ID "{towerId}" gefunden.
                </Text>
                <Button title="Zurück zur Map" onPress={() => router.back()} />
            </View>
        );
    }

    // Haupt-View, wenn alles da ist
    const renderContent = () => {
        switch (tower.type) {
            case 'todoTower':
                return <Text style={styles.title}>📝 To-Do Tower</Text>;
            case 'nutritionTower':
                return <Text style={styles.title}>🍏 Nutrition Tower</Text>;
            case 'mentalHealthTower':
                return <Text style={styles.title}>🧠 Mental Health Tower</Text>;
            default:
                return <Text style={styles.title}>❓ Unbekannter Tower</Text>;
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.debugText}>Tower-ID: {tower.id}</Text>
            <Text style={styles.debugText}>Tower-Name: {tower.name}</Text>
            {renderContent()}

            <FAB
                style={styles.fab}
                small
                icon="arrow-left"
                onPress={() => router.back()}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    fab: {
        position: 'absolute',
        right: 16,
        bottom: 32,
    },
    debugText: {
        fontSize: 14,
        color: '#333',
        marginBottom: 4,
    },
    errorText: {
        fontSize: 16,
        color: 'red',
        marginBottom: 12,
        textAlign: 'center',
    },
});
