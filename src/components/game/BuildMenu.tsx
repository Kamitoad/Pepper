// src/components/game/BuildMenu.tsx

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    ScrollView,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

/** Möbel‐Item aus dem Inventar */
export type InventoryItemType = {
    id: string;
    furniture_id: string;
    furniture_templates: {
        name: string;
        position_type: 'floor' | 'wall' | 'ceiling';
        width: number;   // Breite in Zellen
        height: number;  // Höhe in Zellen
    };
};

/** Props für das Baumenü */
export type BuildMenuProps = {
    items: InventoryItemType[];
    /** Factory, die für ein Item den GestureHandler liefert */
    onCreateGesture: (item: InventoryItemType) => Gesture;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Zoomfaktor für Icon-Maßstab: 20px pro Zelle
const ICON_CELL_SIZE = 20;

export default function BuildMenu({
                                      items,
                                      onCreateGesture,
                                  }: BuildMenuProps) {
    if (items.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.emptyText}>Dein Inventar ist leer.</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Baumenü</Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {items.map(item => {
                    const gesture = onCreateGesture(item);
                    const w = item.furniture_templates.width * ICON_CELL_SIZE;
                    const h = item.furniture_templates.height * ICON_CELL_SIZE;
                    return (
                        <GestureDetector key={item.id} gesture={gesture}>
                            <View style={styles.itemWrapper}>
                                <View style={[styles.iconPlaceholder, { width: w, height: h }]}>
                                    <Text style={styles.iconText}>
                                        {/* Placeholder: Maße */}
                                        {`${item.furniture_templates.width}×${item.furniture_templates.height}`}
                                    </Text>
                                </View>
                                <Text style={styles.itemLabel} numberOfLines={1}>
                                    {item.furniture_templates.name}
                                </Text>
                            </View>
                        </GestureDetector>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.25,  // etwas mehr Platz für Icons+Label
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#ccc',
        paddingTop: 8,
        zIndex: 2,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
        marginLeft: 12,
        marginBottom: 6,
    },
    scrollContent: {
        paddingHorizontal: 12,
        alignItems: 'flex-start',
    },
    itemWrapper: {
        width: 80,              // Maximalbreite pro Item inkl. Label
        alignItems: 'center',
        marginRight: 12,
    },
    iconPlaceholder: {
        backgroundColor: '#eee',
        borderWidth: 1,
        borderColor: '#bbb',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 4,
    },
    iconText: {
        fontSize: 10,
        color: '#666',
    },
    itemLabel: {
        marginTop: 4,
        fontSize: 12,
        color: '#333',
        textAlign: 'center',
    },
    emptyText: {
        color: '#555',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 16,
    },
});
