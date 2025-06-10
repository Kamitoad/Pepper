// src/components/game/GridOverlay.tsx

import React from 'react';
import { View } from 'react-native';

export type GridOverlayProps = {
    width: number;
    height: number;
    cols?: number;
    rows?: number;
    lineColor?: string;
    lineWidth?: number;
};

export default function GridOverlay({
                                        width,
                                        height,
                                        cols = 10,
                                        rows = 10,
                                        lineColor = 'rgba(0,0,0,0.2)',
                                        lineWidth = 1,
                                    }: GridOverlayProps) {
    // Zellmaße exakt aus Container-Dimension
    const cellW = width  / cols;
    const cellH = height / rows;

    // Vertikale Linien
    const verticalLines = Array.from({ length: cols + 1 }, (_, i) => (
        <View
            key={`v-${i}`}
            style={{
                position: 'absolute',
                left:   i * cellW,
                top:    0,
                width:  lineWidth,
                height: height,
                backgroundColor: lineColor,
            }}
        />
    ));

    // Horizontale Linien
    const horizontalLines = Array.from({ length: rows + 1 }, (_, j) => (
        <View
            key={`h-${j}`}
            style={{
                position: 'absolute',
                left:   0,
                top:    j * cellH,
                width:  width,
                height: lineWidth,
                backgroundColor: lineColor,
            }}
        />
    ));

    return (
        <>
            {verticalLines}
            {horizontalLines}
        </>
    );
}
