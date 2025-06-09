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

export type InventoryItemType = {
    id: string;                      // eindeutige Inventory-ID
    furniture_id: string;            // Template-ID
    furniture_templates: {
        name: string;
        position_type: 'floor' | 'wall' | 'ceiling';
        width: number;
        height: number;
    };
};

export type BuildMenuProps = {
    items: InventoryItemType[];
    onCreateGesture: (item: InventoryItemType) => typeof Gesture;
    returnZoneActive?: boolean;
    onMenuLayout?: () => void;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const ICON_CELL_SIZE = 20;

// eslint-disable-next-line react/display-name
const BuildMenu = forwardRef<View, BuildMenuProps>(({
                                                        items,
                                                        onCreateGesture,
                                                        returnZoneActive = false,
                                                        onMenuLayout,
                                                    }, ref) => {
    // 1️ Items nach furniture_id gruppieren und zählen
    const grouped = useMemo(() => {
        const map: Record<string, { sample: InventoryItemType; count: number }> = {};
        items.forEach(item => {
            const key = item.furniture_id;
            if (!map[key]) {
                map[key] = { sample: item, count: 1 };
            } else {
                map[key].count++;
            }
        });
        return Object.values(map);
    }, [items]);

    return (
        <View ref={ref} onLayout={onMenuLayout} style={styles.container}>
            {returnZoneActive && (
                <View style={styles.overlay}>
                    <MaterialCommunityIcons
                        name="arrow-down-bold"
                        size={60}
                        color="rgba(0,0,255,0.7)"
                    />
                </View>
            )}

            {grouped.length === 0 ? (
                <Text style={styles.emptyText}>Dein Inventar ist leer.</Text>
            ) : (
                <>
                    <Text style={styles.title}>Baumenü</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {grouped.map(({ sample, count }) => {
                            const gesture = onCreateGesture(sample);
                            const w = sample.furniture_templates.width * ICON_CELL_SIZE;
                            const h = sample.furniture_templates.height * ICON_CELL_SIZE;
                            return (
                                <GestureDetector key={sample.furniture_id} gesture={gesture}>
                                    <View style={styles.itemWrapper}>
                                        <View style={[styles.iconPlaceholder, { width: w, height: h }]}>
                                            <Text style={styles.iconText}>
                                                {`${sample.furniture_templates.width}×${sample.furniture_templates.height}`}
                                            </Text>
                                        </View>
                                        <View style={styles.labelRow}>
                                            <Text style={styles.itemLabel} numberOfLines={1}>
                                                {sample.furniture_templates.name}
                                            </Text>
                                            {count > 1 && (
                                                <View style={styles.countBadge}>
                                                    <Text style={styles.countText}>×{count}</Text>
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

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.25,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#ccc',
        paddingTop: 8,
        zIndex: 2,
    },
    overlay: {
        position: 'absolute',
        top: -40,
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
