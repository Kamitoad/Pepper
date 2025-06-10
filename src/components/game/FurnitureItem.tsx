// src/components/game/FurnitureItem.tsx
import React from 'react';
import { View, Text, StyleSheet, PixelRatio } from 'react-native';
import { FurnitureTemplate, UserFurniture } from '../../models/Tower';

export function FurnitureItem({
                                  item,
                                  layout,
                                  gridCols,
                                  gridRows,
                              }: {
    item: UserFurniture & { furniture_templates: FurnitureTemplate };
    layout: { width: number; height: number };
    gridCols: number;
    gridRows: number;
}) {
    // rohe Zellgrößen
    const rawCellW = layout.width  / gridCols;
    const rawCellH = layout.height / gridRows;

    // ganzzahlig runden
    const cellW = PixelRatio.roundToNearestPixel(rawCellW);
    const cellH = PixelRatio.roundToNearestPixel(rawCellH);

    // Pixel-Koordinaten
    const left   = cellW * item.pos_x;
    const top    = cellH * item.pos_y;
    const w      = cellW * item.furniture_templates.width;
    const h      = cellH * item.furniture_templates.height;

    return (
        <View style={[styles.container, { left, top, width: w, height: h }]}>
            <Text style={styles.text}>{item.furniture_templates.name}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        backgroundColor: '#ff0',
        borderColor: '#333',
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    text: {
        fontSize: 12,
        color: '#000',
        textAlign: 'center',
    },
});
