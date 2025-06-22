// src/components/game/floor.tsx
import React from 'react';
import {
    Text,
    View,
    PixelRatio,
    Image,
    ImageStyle,
    StyleSheet,
} from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import GridOverlay from './GridOverlay';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { FurnitureItem } from './FurnitureItem';
// @ts-ignore
import { PlacedItem } from '../../hooks/useDragAndDrop';
import {WallAssetMap} from "../../models/WallAssetMap";

type HoverPos = { cellX: number; cellY: number; valid: boolean };
type FloorProps = {
    floor: any;
    width: number;
    height: number;
    buildMode?: boolean;
    placedItems?: PlacedItem[];
    hoverPos?: HoverPos | null;
    hoverSize?: { w: number; h: number } | null;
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
                          onPlaceGesture,
                      }: FloorProps) {
    const cols = 10;
    const rows = 10;
    const rawCellW = width / cols;
    const rawCellH = height / rows;
    const cellW = PixelRatio.roundToNearestPixel(rawCellW);
    const cellH = PixelRatio.roundToNearestPixel(rawCellH);
    const extraX = PixelRatio.roundToNearestPixel((width - cellW * cols) / 2);
    const extraY = PixelRatio.roundToNearestPixel((height - cellH * rows) / 2);

    // Highlight-Layer (Build Mode)
    const highlights = buildMode && hoverPos && hoverSize
        ? Array.from({ length: hoverSize.h }, (_, dy) =>
            Array.from({ length: hoverSize.w }, (_, dx) => {
                const left = extraX + (hoverPos.cellX + dx) * cellW;
                const top  = extraY + (hoverPos.cellY + dy) * cellH;
                return (
                    <View
                        key={`hl-${dx}-${dy}`}
                        style={{
                            position: 'absolute' as const,
                            left, top, width: cellW, height: cellH,
                            backgroundColor: hoverPos.valid
                                ? 'rgba(255,165,0,0.4)'
                                : 'rgba(255,0,0,0.4)',
                        }}
                    />
                );
            })
        ).flat()
        : [];

    // Wallpaper-Quelle
    const wallKey = (floor.wall_key as string) || 'office_standard';
    const source  = WallAssetMap[wallKey];

    // Tile-Logik
    const tileSize = 64; // oder dynamisch z.B. Math.min(cellW, cellH)
    const tilesX = Math.ceil(width / tileSize);
    const tilesY = Math.ceil(height / tileSize);

    return (
        <View style={[gameStyles.floor, { width, height, position: 'relative', overflow: "hidden" }]}>
            {/* 1) Wallpaper-Kacheln */}
            <View style={StyleSheet.absoluteFill}>
                {Array.from({ length: tilesY }).map((_, y) =>
                    Array.from({ length: tilesX }).map((_, x) => {
                        const left = x * tileSize;
                        const top  = y * tileSize;
                        return (
                            <Image
                                key={`tile-${x}-${y}`}
                                source={source}
                                style={[
                                    styles.tile,
                                    { left, top, width: tileSize, height: tileSize },
                                ]}
                            />
                        );
                    })
                )}
            </View>

            {/* 2) Gitter & Build-Highlights */}
            {buildMode && (
                <View style={{ position: 'absolute', left: extraX, top: extraY, width: cellW * cols, height: cellH * rows }}>
                    <GridOverlay width={cellW*cols} height={cellH*rows} cols={cols} rows={rows} />
                </View>
            )}
            {highlights}

            {/* 3) Titel und Möblierung */}
            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>
            {placedItems.map(pi => {
                const furnitureProps = { item: pi, layout: { width, height }, gridCols: cols, gridRows: rows };
                const key = pi.id;
                return buildMode
                    ? (<GestureDetector key={key} gesture={onPlaceGesture(pi)}><FurnitureItem {...furnitureProps} /></GestureDetector>)
                    : (<FurnitureItem key={key} {...furnitureProps} />);
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    tile: {
        position: 'absolute' as const,
        resizeMode: 'cover', // Skaliert jede 512×512 auf 64×64
    } as ImageStyle,
});
