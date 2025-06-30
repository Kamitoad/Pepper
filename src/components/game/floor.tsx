import React, { JSX, memo, useMemo } from 'react';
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
  // @ts-ignore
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

  const contentW = width;
  const contentH = height;

  const cellW = PixelRatio.roundToNearestPixel(contentW / cols);
  const cellH = PixelRatio.roundToNearestPixel(contentH / rows);

  const extraX = 0;
  const extraY = 0;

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
          />,
        );
      }
    }
    return views;
  }, [buildMode, hoverPos, hoverSize, cellW, cellH, extraX, extraY]);

  const wallKey = (floor.wall_key as string) || 'office_standard';
  const wallpaper: ImageSourcePropType = WallAssetMap[wallKey];

  return (
    <View style={[gameStyles.floor, { overflow: 'visible', marginTop: -3 }]}>
      <View
        style={{
          width: contentW,
          height: contentH,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Image source={wallpaper} style={styles.wallpaper} />

        {buildMode && (
          <View
            style={{
              position: 'absolute',
              left: extraX,
              top: extraY,
              width: contentW,
              height: contentH,
            }}
          >
            <GridOverlay
              width={contentW}
              height={contentH}
              cols={cols}
              rows={rows}
            />
          </View>
        )}

        {highlights}

        {placedItems.map(pi => {
          const key = pi.id;
          const furnitureProps = {
            item: pi,
            layout: { width: contentW, height: contentH },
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
    </View>
  );
};

export const Floor = memo(FloorComponent);

const styles = StyleSheet.create({
  wallpaper: {
    ...StyleSheet.absoluteFillObject,
    width: undefined, // repeat
    height: undefined, // repeat
  } as ImageStyle,
});
