// src/components/game/BuildMenu.tsx

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    FlatList,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

/** Möbel‐Item aus dem Inventar */
export type InventoryItemType = {
    id: string;
    furniture_id: string;
    furniture_templates: {
        name: string;
        position_type: 'floor' | 'wall' | 'ceiling';
        width: number;
        height: number;
    };
};

/** Props für das Baumenü */
export type BuildMenuProps = {
    items: InventoryItemType[];
    /** Factory, die für ein Item den GestureHandler liefert */
    onCreateGesture: (item: InventoryItemType) => Gesture;
};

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
            <FlatList
                data={items}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                    const gesture = onCreateGesture(item);
                    return (
                        <GestureDetector gesture={gesture}>
                            <View style={styles.itemContainer}>
                                <Text style={styles.itemText}>
                                    {item.furniture_templates.name}
                                </Text>
                            </View>
                        </GestureDetector>
                    );
                }}
            />
        </View>
    );
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.2,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#ccc',
        paddingHorizontal: 12,
        paddingTop: 8,
        zIndex: 2,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    emptyText: {
        color: '#555',
        fontSize: 14,
    },
    listContent: {
        paddingBottom: 8,
    },
    itemContainer: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 4,
        marginBottom: 6,
        backgroundColor: '#eef',
    },
    itemText: {
        fontSize: 16,
        color: '#333',
    },
});
