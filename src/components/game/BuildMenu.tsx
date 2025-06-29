
import React, { forwardRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Image,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { BuildMenuProps, InventoryItemType } from '../../models/BuildMenu';
import { assetMap } from '../../models/AssetMap';

// Retrieve device screen dimensions for responsive layout
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Layout constants: horizontal padding, tile margins, number of columns, and scale factor
const H_PADDING = 12;
const TILE_MARGIN = 8;
const NUM_COLS = 3;
const TILE_SCALE = 0.5;

// Calculate base tile width based on screen width and margins, then apply scale
const baseTileWidth =
  (SCREEN_WIDTH - H_PADDING * 2 - NUM_COLS * TILE_MARGIN * 2) / NUM_COLS;
const TILE_WIDTH = baseTileWidth * TILE_SCALE;
// Add extra space below the image for labels/badges
const TILE_HEIGHT = TILE_WIDTH + 24;

type AnimatedBuildMenuProps = BuildMenuProps & {
  /**
   * When true, the menu is hidden (animated off-screen) and not interactive
   */
  hidden?: boolean;
};

/**
 * BuildMenu component: displays inventory items in a bottom sheet
 * Supports grouping identical items and drag gestures for each tile
 */
// eslint-disable-next-line react/display-name
const BuildMenu = forwardRef<View, AnimatedBuildMenuProps>(
  ({ items, onCreateGesture, onMenuLayout, hidden = false }, ref) => {
    // Define animated style: slide up/down and fade in/out based on `hidden`
    const animStyle = useAnimatedStyle(() => ({
      transform: [
        {
          translateY: withTiming(hidden ? TILE_HEIGHT * 2 : 0, {
            duration: 200,
          }),
        },
      ],
      opacity: withTiming(hidden ? 0 : 1, { duration: 200 }),
      height: withTiming(hidden ? 0 : SCREEN_HEIGHT * 0.3, { duration: 200 }),
    }));

    // Group items by furniture_id so duplicates show a badge count
    const grouped = useMemo(() => {
      const map: Record<string, { sample: InventoryItemType; count: number }> =
        {};
      items.forEach(item => {
        const key = item.furniture_id;
        if (!map[key]) map[key] = { sample: item, count: 1 };
        else map[key].count++;
      });
      return Object.values(map);
    }, [items]);

    return (
      <View style={styles.wrapper}>
        {/* Animated container with slide/fade and layout callback */}
        <Animated.View
          ref={ref}
          onLayout={onMenuLayout}
          style={[styles.container, animStyle]}
          pointerEvents={hidden ? 'none' : 'auto'}
        >
          {/* Show placeholder text if inventory is empty */}
          {grouped.length === 0 ? (
            <Text style={styles.emptyText}>Dein Inventar ist leer.</Text>
          ) : (
            <>
              {/* Menu title */}
              <Text style={styles.title}>Baumenü</Text>

              {/* Scrollable grid of item tiles */}
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.gridContent}
                showsVerticalScrollIndicator
              >
                {grouped.map(({ sample, count }) => {
                  // Determine image asset for this item
                  const assetKey = sample.furniture_templates.asset_key;
                  const assetSource = assetMap[assetKey];
                  // Create drag gesture for this tile
                  const gesture = onCreateGesture(sample);

                  return (
                    <GestureDetector
                      key={sample.furniture_id}
                      // @ts-ignore
                      gesture={gesture}
                    >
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
                        {/* Display item name, truncated if too long */}
                        <Text style={styles.itemLabel} numberOfLines={1}>
                          {sample.furniture_templates.name}
                        </Text>
                        {/* Show badge if more than one of this item */}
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
        </Animated.View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  /**
   * Wrapper positions the menu at the bottom of the screen
   */
  wrapper: {
    position: 'absolute',
    bottom: 0,
    width: SCREEN_WIDTH,
    alignItems: 'center',
  },
  /**
   * Container for menu content with border top
   */
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.3,
    backgroundColor: '#ecdfd8',
    borderTopWidth: 6,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    paddingTop: 8,
    paddingRight: 60,
    zIndex: 2,
  },
  /** Title text at top of menu */
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginLeft: 14,
    marginBottom: 6,
  },
  /** ScrollView styling */
  scrollView: {
    flex: 1,
    paddingHorizontal: H_PADDING,
  },
  /** Flex-wrap grid layout */
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  /** Individual item tile */
  tile: {
    width: TILE_WIDTH * 1.2,
    height: TILE_HEIGHT,
    margin: TILE_MARGIN,
    alignItems: 'center',
    borderRadius: 8,
    borderStyle: 'solid',
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#d4b8a8',
    paddingTop: 8,
  },
  /** Image inside tile */
  tileImage: {
    width: TILE_WIDTH * 0.8,
    height: TILE_WIDTH * 0.8,
    marginBottom: 4,
  },
  /** Fallback styling for missing image */
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ddd',
  },
  /** Label under the image */
  itemLabel: {
    fontSize: 14,
    color: 'black',
    maxWidth: TILE_WIDTH * 0.9,
    textAlign: 'center',
  },
  /** Badge showing count of duplicate items */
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
    fontSize: 14,
    color: '#333',
  },
  /** Text when inventory is empty */
  emptyText: {
    color: '#555',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default BuildMenu;
