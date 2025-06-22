// src/components/game/BuildMenu.tsx
import React, { forwardRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Image,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BuildMenuProps, InventoryItemType } from '../../models/BuildMenu';
import { assetMap } from '../../models/AssetMap';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Layout-Konstanten
const H_PADDING = 12;      // Padding links/rechts im Container
const TILE_MARGIN = 8;     // Außenabstand jeder Kachel
const NUM_COLS = 3;        // Anzahl Spalten im Grid
const TILE_SCALE = 0.5;    // Faktor, um die Kachelgröße auf ~50% zu reduzieren

// Breite pro Kachel (dank TILE_SCALE etwa halb so groß wie vorher)
const baseTileWidth = (SCREEN_WIDTH - H_PADDING * 2 - NUM_COLS * TILE_MARGIN * 2) / NUM_COLS;
const TILE_WIDTH = baseTileWidth * TILE_SCALE;
const TILE_HEIGHT = TILE_WIDTH + 24;

const BuildMenu = forwardRef<View, BuildMenuProps>(
    ({ items, onCreateGesture, returnZoneActive = false, onMenuLayout }, ref) => {
      const grouped = useMemo(() => {
        const map: Record<string, { sample: InventoryItemType; count: number }> = {};
        items.forEach(item => {
          const key = item.furniture_id;
          if (!map[key]) map[key] = { sample: item, count: 1 };
          else map[key].count++;
        });
        return Object.values(map);
      }, [items]);

      return (
          <View ref={ref} onLayout={onMenuLayout} style={styles.container}>
            {returnZoneActive && (
                <View style={styles.overlay}>
                  <MaterialCommunityIcons
                      name="arrow-down-bold"
                      size={60}
                      color="rgba(0,0,255,0.7)"
                  />
                </View>
            )}

            {grouped.length === 0 ? (
                <Text style={styles.emptyText}>Your inventory is empty.</Text>
            ) : (
                <>
                  <Text style={styles.title}>Build Menu</Text>
                  <ScrollView
                      style={styles.scrollView}
                      contentContainerStyle={styles.gridContent}
                      showsVerticalScrollIndicator
                  >
                    {grouped.map(({ sample, count }) => {
                      const assetKey = sample.furniture_templates.asset_key;
                      const assetSource = assetMap[assetKey];
                      const gesture = onCreateGesture(sample);

                      return (
                          <GestureDetector key={sample.furniture_id} gesture={gesture}>
                            <View style={styles.tile}>
                              {assetSource ? (
                                  <Image
                                      source={assetSource}
                                      style={styles.tileImage}
                                      resizeMode="contain"
                                  />
                              ) : (
                                  <View style={[styles.tileImage, styles.noImage]}>
                                    <Text>?</Text>
                                  </View>
                              )}
                              <Text style={styles.itemLabel} numberOfLines={1}>
                                {sample.furniture_templates.name}
                              </Text>
                              {count > 1 && (
                                  <View style={styles.countBadge}>
                                    <Text style={styles.countText}>×{count}</Text>
                                  </View>
                              )}
                            </View>
                          </GestureDetector>
                      );
                    })}
                  </ScrollView>
                </>
            )}
          </View>
      );
    }
);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.3, // etwas kompakter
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
  scrollView: {
    flex: 1,
    paddingHorizontal: H_PADDING,
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
    margin: TILE_MARGIN,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    paddingTop: 8,
  },
  tileImage: {
    width: TILE_WIDTH * 0.8,
    height: TILE_WIDTH * 0.8,
    marginBottom: 4,
  },
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ddd',
  },
  itemLabel: {
    fontSize: 10,
    color: '#333',
    maxWidth: TILE_WIDTH * 0.9,
    textAlign: 'center',
  },
  countBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  countText: {
    fontSize: 10,
    color: '#333',
  },
  emptyText: {
    color: '#555',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default BuildMenu;
