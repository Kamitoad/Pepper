// src/components/game/BuildMenu.tsx

import React, { forwardRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    ScrollView,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BuildMenuProps, InventoryItemType } from '../../models/BuildMenu';

// Get screen dimensions for responsive styling
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
// Define a base cell size for icon placeholders
const ICON_CELL_SIZE = 20;

/**
 * BuildMenu
 *
 * A bottom-docked panel that shows the user's inventory as draggable items.
 * Identical items are grouped with a count badge.
 * Supports an overlay when the return/drop zone is active.
 */
// eslint-disable-next-line react/display-name
const BuildMenu = forwardRef<View, BuildMenuProps>(({
                                                        items,               // full list of inventory items
                                                        onCreateGesture,     // factory to create drag gestures for each item
                                                        returnZoneActive = false, // whether the drop zone is highlighted
                                                        onMenuLayout,        // callback for when the menu is laid out
                                                    }, ref) => {
    // Group items by their template ID and count duplicates
    const grouped = useMemo(() => {
        const map: Record<string, { sample: InventoryItemType; count: number }> = {};
        items.forEach(item => {
            const key = item.furniture_id;
            if (!map[key]) {
                // store one sample and initialize count
                map[key] = { sample: item, count: 1 };
            } else {
                // increment count for duplicates
                map[key].count++;
            }
        });
        return Object.values(map);
    }, [items]);

    return (
        <View
            ref={ref}
            onLayout={onMenuLayout}
            style={styles.container}
        >
            { /* Overlay indicator when dropping back into inventory */ }
            {returnZoneActive && (
                <View style={styles.overlay}>
                    <MaterialCommunityIcons
                        name="arrow-down-bold"
                        size={60}
                        color="rgba(0,0,255,0.7)"
                    />
                </View>
            )}

            { /* If no items, show empty state */ }
            {grouped.length === 0 ? (
                <Text style={styles.emptyText}>
                    Your inventory is empty.
                </Text>
            ) : (
                <>
                    { /* Title of the build menu */ }
                    <Text style={styles.title}>Build Menu</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        { /* Render each group as one draggable icon */ }
                        {grouped.map(({ sample, count }) => {
                            // create a drag gesture for this sample item
                            const gesture = onCreateGesture(sample);
                            // calculate placeholder size based on template dimensions
                            const w = sample.furniture_templates.width * ICON_CELL_SIZE;
                            const h = sample.furniture_templates.height * ICON_CELL_SIZE;

                            return (
                                <GestureDetector
                                    key={sample.furniture_id}
                                    gesture={gesture}
                                >
                                    <View style={styles.itemWrapper}>
                                        { /* Icon placeholder sized to item dimensions */ }
                                        <View style={[styles.iconPlaceholder, { width: w, height: h }]}>
                                            <Text style={styles.iconText}>
                                                {`${sample.furniture_templates.width}×${sample.furniture_templates.height}`}
                                            </Text>
                                        </View>
                                        { /* Label row with name and optional count badge */ }
                                        <View style={styles.labelRow}>
                                            <Text style={styles.itemLabel} numberOfLines={1}>
                                                {sample.furniture_templates.name}
                                            </Text>
                                            {count > 1 && (
                                                <View style={styles.countBadge}>
                                                    <Text style={styles.countText}>
                                                        ×{count}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                </GestureDetector>
                            );
                        })}
                    </ScrollView>
                </>
            )}
        </View>
    );
});

export default BuildMenu;

// Styles for BuildMenu component
const styles = StyleSheet.create({
    container: {
        position: 'absolute',       // dock to bottom
        bottom: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.25, // occupy quarter of screen height
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#ccc',
        paddingTop: 8,
        zIndex: 2,
    },
    overlay: {
        position: 'absolute',
        top: -40,                   // float above the menu
        alignSelf: 'center',
        zIndex: 3,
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
        width: 80,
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
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    itemLabel: {
        fontSize: 12,
        color: '#333',
        maxWidth: 60,
    },
    countBadge: {
        marginLeft: 4,
        backgroundColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 4,
        paddingVertical: 1,
    },
    countText: {
        fontSize: 10,
        color: '#333',
    },
    emptyText: {
        color: '#555',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 16,
    },
});
