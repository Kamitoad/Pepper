// src/components/game/floor.tsx

import React from 'react';
import { Text, View, PixelRatio } from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import { FurnitureTemplate, UserFurniture } from '../../models/Tower';
import GridOverlay from './GridOverlay';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { FurnitureItem } from './FurnitureItem';

export type PlacedItem = UserFurniture & { furniture_templates: FurnitureTemplate } & {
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
    onCreateGesture: (item: UserFurniture & { furniture_templates: FurnitureTemplate }) => Gesture;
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

    // Zellgrößen (roh)
    const rawCellW = width / cols;
    const rawCellH = height / rows;
    // Zellgrößen (Pixel-gerundet)
    const cellW = PixelRatio.roundToNearestPixel(rawCellW);
    const cellH = PixelRatio.roundToNearestPixel(rawCellH);
    // Reste zentriert, ebenfalls gerundet
    const rawExtraX = (width  - cellW * cols) / 2;
    const rawExtraY = (height - cellH * rows) / 2;
    const extraX = PixelRatio.roundToNearestPixel(rawExtraX);
    const extraY = PixelRatio.roundToNearestPixel(rawExtraY);

    // Highlights bei Drag-&-Drop
    const highlights =
        buildMode && hoverPos && hoverSize
            ? Array.from({ length: hoverSize.h }, (_, dy) =>
                Array.from({ length: hoverSize.w }, (_, dx) => {
                    const left = extraX + (hoverPos.cellX + dx) * cellW;
                    const top = extraY + (hoverPos.cellY + dy) * cellH;
                    return (
                        <View
                            key={`hl-${dx}-${dy}`}
                            style={{
                                position: 'absolute',
                                left,
                                top,
                                width: cellW,
                                height: cellH,
                                backgroundColor: hoverPos.valid
                                    ? 'rgba(255,165,0,0.4)'
                                    : 'rgba(255,0,0,0.4)',
                            }}
                        />
                    );
                })
            ).flat()
            : [];

    return (
        <View
            style={[
                gameStyles.floor,
                { width, height, position: 'relative' },
            ]}
        >
            {buildMode && (
                <View
                    style={{
                        position: 'absolute',
                        left:   extraX,             // ← jetzt ganzzahlig
                        top:    extraY,             // ← jetzt ganzzahlig
                        width:  cellW * cols,
                        height: cellH * rows,
                    }}
                >
                    <GridOverlay
                        width={cellW * cols}
                        height={cellH * rows}
                        cols={cols}
                        rows={rows}
                    />
                </View>
            )}

            {highlights}

            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {/* Backend-Möbel */}
            {floor.user_furniture.map((u: any) => {
                const item = u as UserFurniture & { furniture_templates: FurnitureTemplate };
                const furnitureProps = {
                    item,
                    layout: { width, height },
                    gridCols: cols,
                    gridRows: rows,
                };
                if (buildMode) {
                    const gesture = onCreateGesture(item);
                    return (
                        <GestureDetector key={`db-${u.id}`} gesture={gesture}>
                            <FurnitureItem {...furnitureProps} />
                        </GestureDetector>
                    );
                }
                return <FurnitureItem key={`db-${u.id}`} {...furnitureProps} />;
            })}

            {/* Lokal platzierte Möbel */}
            {placedItems.map((pi) => {
                const furnitureProps = {
                    item: pi,
                    layout: { width, height },
                    gridCols: cols,
                    gridRows: rows,
                };
                if (buildMode) {
                    const gesture = onPlaceGesture(pi);
                    return (
                        <GestureDetector key={`local-${pi.id}`} gesture={gesture}>
                            <FurnitureItem {...furnitureProps} />
                        </GestureDetector>
                    );
                }
                return <FurnitureItem key={`local-${pi.id}`} {...furnitureProps} />;
            })}
        </View>
    );
}