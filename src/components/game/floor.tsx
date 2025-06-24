// src/components/game/Floor.tsx
import React, {JSX, memo, useMemo } from 'react';
import {
    Text,
    View,
    PixelRatio,
    Image,
    StyleSheet,
    ImageStyle,
    ImageSourcePropType,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { gameStyles } from '../../styles/gameStyles';
import GridOverlay from './GridOverlay';
import { FurnitureItem } from './FurnitureItem';
// @ts-ignore – vorhandenes Modell
import { PlacedItem } from '../../hooks/useDragAndDrop';
import { WallAssetMap } from '../../models/WallAssetMap';

type HoverPos = { cellX: number; cellY: number; valid: boolean };

export type FloorProps = {
    floor: any;
    width: number;
    height: number;
    buildMode?: boolean;
    placedItems?: PlacedItem[];
    hoverPos?: HoverPos | null;
    hoverSize?: { w: number; h: number } | null;
    onPlaceGesture: (item: PlacedItem) => Gesture;
};

const FloorComponent = ({
                            floor,
                            width,
                            height,
                            buildMode = false,
                            placedItems = [],
                            hoverPos,
                            hoverSize,
                            onPlaceGesture,
                        }: FloorProps) => {
    const cols = 10;
    const rows = 10;

    // Zell-Dimensionen einmalig berechnen
    const rawCellW = width / cols;
    const rawCellH = height / rows;
    const cellW = PixelRatio.roundToNearestPixel(rawCellW);
    const cellH = PixelRatio.roundToNearestPixel(rawCellH);
    const extraX = PixelRatio.roundToNearestPixel((width - cellW * cols) / 2);
    const extraY = PixelRatio.roundToNearestPixel((height - cellH * rows) / 2);

    // Hover-Highlights memoisieren
    const highlights = useMemo(() => {
        if (!buildMode || !hoverPos || !hoverSize) return null;
        const views: JSX.Element[] = [];
        for (let dy = 0; dy < hoverSize.h; dy++) {
            for (let dx = 0; dx < hoverSize.w; dx++) {
                const left = extraX + (hoverPos.cellX + dx) * cellW;
                const top = extraY + (hoverPos.cellY + dy) * cellH;
                views.push(
                    <View
                        key={`hl-${dx}-${dy}`}
                        style={{
                            position: 'absolute',
                            left,
                            top,
                            width: cellW,
                            height: cellH,
                            backgroundColor: hoverPos.valid
                                ? 'rgba(255,165,0,0.35)'
                                : 'rgba(255,0,0,0.35)',
                        }}
                    />
                );
            }
        }
        return views;
    }, [buildMode, hoverPos, hoverSize, cellW, cellH, extraX, extraY]);

    // Wallpaper-Quelle
    const wallKey = (floor.wall_key as string) || 'office_standard';
    const wallpaper: ImageSourcePropType = WallAssetMap[wallKey];

    return (
        <View
            style={[
                gameStyles.floor,
                { width, height, position: 'relative', overflow: 'hidden' },
            ]}
        >
            {/** EIN Image statt viele Tiles **/}
            <Image
                source={wallpaper}
                style={styles.wallpaper}
                resizeMode="repeat"
            />

            {/** Gitternetz **/}
            {buildMode && (
                <View
                    style={{
                        position: 'absolute',
                        left: extraX,
                        top: extraY,
                        width: cellW * cols,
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

            {/** Hover-Layer **/}
            {highlights}

            {/** Etagen-Titel **/}
            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {/** Möbel **/}
            {placedItems.map(pi => {
                const key = pi.id;
                const furnitureProps = {
                    item: pi,
                    layout: { width, height },
                    gridCols: cols,
                    gridRows: rows,
                };
                return buildMode ? (
                    <GestureDetector key={key} gesture={onPlaceGesture(pi)}>
                        <FurnitureItem {...furnitureProps} />
                    </GestureDetector>
                ) : (
                    <FurnitureItem key={key} {...furnitureProps} />
                );
            })}
        </View>
    );
};

export const Floor = memo(FloorComponent);

const styles = StyleSheet.create({
    wallpaper: {
        ...StyleSheet.absoluteFillObject,
        width: undefined,  // nötig für repeat
        height: undefined, // nötig für repeat
    } as ImageStyle,
});
