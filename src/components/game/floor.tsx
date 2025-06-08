// src/components/game/floor.tsx

import React from 'react';
import { Text, View } from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import { FurnitureItem } from './FurnitureItem';
import GridOverlay from './GridOverlay';
import type { InventoryItemType } from './BuildMenu';

type HoverPos = {
    cellX: number;
    cellY: number;
};

type FloorProps = {
    floor: any;
    width: number;
    height: number;
    buildMode?: boolean;
    placedItems?: Array<InventoryItemType & { floorId: string; pos_x: number; pos_y: number }>;
    // neu:
    hoverPos?: HoverPos | null;
    hoverSize?: { w: number; h: number } | null;
    onCreateGesture: (item: InventoryItemType) => any;
};

export function Floor({
                          floor,
                          width,
                          height,
                          buildMode = false,
                          placedItems = [],
                          hoverPos,
                          hoverSize,
                      }: FloorProps) {
    const cols = 10, rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;

    // Erzeuge Highlight-Kästchen
    const highlights = hoverPos && hoverSize
        ? Array.from({ length: hoverSize.h }, (_, dy) =>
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
                            backgroundColor: 'rgba(255,165,0,0.4)',
                        }}
                    />
                );
            })
        ).flat()
        : null;

    return (
        <View style={[gameStyles.floor, { width, height, position: 'relative' }]}>
            {buildMode && <GridOverlay width={width} height={height} cols={cols} rows={rows} />}

            {/* Hover-Highlights */}
            {buildMode && highlights}

            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {floor.user_furniture.map((u: any) => (
                <FurnitureItem
                    key={`db-${u.id}`}
                    item={u}
                    layout={{ width, height }}
                    gridCols={cols}
                    gridRows={rows}
                />
            ))}

            {placedItems.map((pi) => (
                <FurnitureItem
                    key={`local-${pi.id}`}
                    item={{
                        ...pi,
                        pos_x: pi.pos_x,
                        pos_y: pi.pos_y,
                        furniture_templates: pi.furniture_templates,
                    }}
                    layout={{ width, height }}
                    gridCols={cols}
                    gridRows={rows}
                />
            ))}
        </View>
    );
}
