// src/components/game/floor.tsx

import React from 'react';
import { Text, View } from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import { FurnitureItem } from './FurnitureItem';
import GridOverlay from './GridOverlay';
import type { InventoryItemType } from './BuildMenu';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

export type PlacedItem = InventoryItemType & {
    floorId: string;
    pos_x: number;
    pos_y: number;
};

type HoverPos = {
    cellX: number;
    cellY: number;
    valid: boolean;
};

type FloorProps = {
    floor: any;
    width: number;
    height: number;
    buildMode?: boolean;
    placedItems?: PlacedItem[];
    hoverPos?: HoverPos | null;
    hoverSize?: { w: number; h: number } | null;
    onCreateGesture: (item: InventoryItemType) => Gesture;
    onPlaceGesture: (item: PlacedItem) => Gesture;
};

export function Floor({
                          floor,
                          width,
                          height,
                          buildMode = false,
                          placedItems = [],
                          hoverPos,
                          hoverSize,
                          onCreateGesture,
                          onPlaceGesture,
                      }: FloorProps) {
    const cols = 10;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;

    const highlights =
        buildMode &&
        hoverPos &&
        hoverSize &&
        Array.from({ length: hoverSize.h }, (_, dy) =>
            Array.from({ length: hoverSize.w }, (_, dx) => {
                const x = (hoverPos.cellX + dx) * cellW;
                const y = (hoverPos.cellY + dy) * cellH;
                return (
                    <View
                        key={`hl-${dx}-${dy}`}
                        style={{
                            position: 'absolute',
                            left: x,
                            top: y,
                            width: cellW,
                            height: cellH,
                            backgroundColor: hoverPos.valid
                                ? 'rgba(255,165,0,0.4)'
                                : 'rgba(255,0,0,0.4)',
                        }}
                    />
                );
            })
        ).flat();

    return (
        <View
            style={[
                gameStyles.floor,
                { width, height, position: 'relative' },
            ]}
        >
            {buildMode && (
                <GridOverlay width={width} height={height} cols={cols} rows={rows} />
            )}
            {highlights}

            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {/* Backend-Möbel */}
            {floor.user_furniture.map((u: any) => (
                <FurnitureItem
                    key={`db-${u.id}`}
                    item={u}
                    layout={{ width, height }}
                    gridCols={cols}
                    gridRows={rows}
                />
            ))}

            {/* Bereits platzierte Möbel: nur im Build-Mode draggable */}
            {placedItems.map(pi => {
                const itemProps = {
                    item: {
                        ...pi,
                        pos_x: pi.pos_x,
                        pos_y: pi.pos_y,
                        furniture_templates: pi.furniture_templates,
                    },
                    layout: { width, height },
                    gridCols: cols,
                    gridRows: rows,
                };

                if (buildMode) {
                    const gesture = onPlaceGesture(pi);
                    return (
                        <GestureDetector key={`local-${pi.id}`} gesture={gesture}>
                            <FurnitureItem {...itemProps} />
                        </GestureDetector>
                    );
                } else {
                    return <FurnitureItem key={`local-${pi.id}`} {...itemProps} />;
                }
            })}
        </View>
    );
}
