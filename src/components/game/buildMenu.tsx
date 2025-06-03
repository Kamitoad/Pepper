import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * BuildMenu: Platzhalter-Komponente für das Baumenü,
 * das am unteren Bildschirmrand angezeigt wird, wenn buildMode aktiv ist.
 * Hier später Items aus Supabase laden und darstellen.
 */
export default function BuildMenu() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Baumenü</Text>
            {/* Hier später Inventar-Items fetchen und rendern */}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.2, // 20% der Bildschirmhöhe
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#ccc',
        padding: 12,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2, // Damit es über dem Tower-ScrollView liegt
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
});
