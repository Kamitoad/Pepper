// src/components/game/FurnitureItem.tsx
import React from 'react';
import {View, Text, PixelRatio, StyleSheet, Image} from 'react-native';
import { FurnitureTemplate, UserFurniture } from '../../models/Tower';
import {PlacedAssetMap} from "../../models/PlacedAssetMap";

export function FurnitureItem({
                                item,
                                layout,
  gridCols,
                                gridRows,
                              }: {
  item: UserFurniture & { furniture_templates: FurnitureTemplate & { assetKey: string } };
  layout: { width: number; height: number };
  gridCols: number;
  gridRows: number;
}) {
  const rawCellW = layout.width / gridCols;
  const rawCellH = layout.height / gridRows;
  const cellW = PixelRatio.roundToNearestPixel(rawCellW);
  const cellH = PixelRatio.roundToNearestPixel(rawCellH);

  const left = cellW * item.pos_x;
  const top = cellH * item.pos_y;
  const w = cellW * item.furniture_templates.width;
  const h = cellH * item.furniture_templates.height;

  // pull the image out of your map
  const source = PlacedAssetMap[item.furniture_templates.asset_key];
  console.log(
      'FurnitureItem:',
      'key=', item.furniture_templates.asset_key,
      'mapKeys=', Object.keys(PlacedAssetMap)
  );


  return (
      <View style={[styles.container, { left, top, width: w, height: h }]}>
        {source ? (
        <Image
                source={source}
                style={{ width: w, height: h }}
          resizeMode="contain"
            />
        ) : (
            <View style={styles.fallback}>
              <Text style={styles.text}>?</Text>
            </View>
        )}
      </View>
  );
}


export const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 10,
  },
  fallback: {
    flex: 1,
    backgroundColor: '#ff0',
    borderColor: '#333',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
  },
});
