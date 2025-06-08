// src/components/game/BuildMenu.tsx

import React, { forwardRef } from 'react';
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
    id: string;
    furniture_id: string;
    furniture_templates: {
        name: string;
        position_type: 'floor' | 'wall' | 'ceiling';
        width: number;
        height: number;
    };
};

export type BuildMenuProps = {
    items: InventoryItemType[];
    onCreateGesture: (item: InventoryItemType) => Gesture;
    /** ob gerade über dem Menü gedroppt wird */
    returnZoneActive?: boolean;
    /** Callback, wenn das Layout (Position/Höhe) des Menüs neu gemessen werden soll */
    onMenuLayout?: () => void;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
// Zoomfaktor für Icon-Maßstab: 20px pro Zelle
const ICON_CELL_SIZE = 20;

const BuildMenu = forwardRef<View, BuildMenuProps>(({
                                                        items,
                                                        onCreateGesture,
                                                        returnZoneActive = false,
                                                        onMenuLayout,
                                                    }, ref) => {
    return (
        <View ref={ref} onLayout={onMenuLayout} style={styles.container}>
            {/* Overlay-Pfeil, wenn aktiv */}
            {returnZoneActive && (
                <View style={styles.overlay}>
                    <MaterialCommunityIcons
                        name="arrow-down-bold"
                        size={60}
                        color="rgba(0,0,255,0.7)"
                    />
                </View>
            )}

            {items.length === 0 ? (
                <Text style={styles.emptyText}>Dein Inventar ist leer.</Text>
            ) : (
                <>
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
