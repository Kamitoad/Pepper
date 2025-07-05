import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ImageBackground,
  LayoutChangeEvent,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/utils/supabase';
import { Tower } from '../../../src/models/Tower';
import ContextualFab from '../../../src/components/Navigation/ContextualFab';
import { getAllCurrency } from '../../../src/services/currency';
import { useFocusEffect } from '@react-navigation/native';

// Background image for the map screen
const MAP_BG = require('../../../src/assets/backgrounds/mapBackground.jpg');

// Original image dimensions and ratio
const IMAGE_WIDTH = 600;
const IMAGE_HEIGHT = 1900;
const IMG_RATIO = IMAGE_WIDTH / IMAGE_HEIGHT;
const NutritionIcon = require('../../../src/assets/icons/nutrition_sharp.png');
const RegularIcon = require('../../../src/assets/icons/regular_sharp.png');

// Predefined hit areas (percent-based) for each tower type
const HIT_AREAS: Record<
  'todoTower' | 'nutritionTower',
  { x: number; y: number; w: number; h: number }
> = {
  // Coordinates and size as percentage of image
  todoTower: { x: -19.0, y: 45.5, w: 51.0, h: 30.0 },
  nutritionTower: { x: 89.0, y: 32.5, w: 40.0, h: 28.5 },
};

export default function MapScreen() {
  // List of towers fetched from the database
  const [towers, setTowers] = useState<Tower[]>([]);
  // Loading flag for initial data fetch
  const [loading, setLoading] = useState(true);
  // Measured layout of the map container (width & height)
  const [layout, setLayout] = useState<{
    width: number;
    height: number;
  } | null>(null);
  // Currency counts per tower type: index 0 for todoTower, index 1 for nutritionTower
  const [currencies, setCurrencies] = useState<number[]>([0, 0]);

  const router = useRouter();

  const [isFocused, setIsFocused] = useState(false);

  // Sobald die Screen fokussiert wird, setzen wir isFocused = true
  useFocusEffect(
    React.useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    // Fetch all towers from Supabase
    (async () => {
      const { data, error } = await supabase
        .from('towers')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) {
        console.error('MapScreen Supabase error:', error);
      } else {
        setTowers(data);
      }
      setLoading(false);
    })();

    // Fetch all currency amounts from our service
    (async () => {
      try {
        const all = await getAllCurrency();
        // Expect an array sorted by currency_id
        setCurrencies(all);
      } catch (e) {
        console.error('Currency load error', e);
      }
    })();
  }, []);
  useEffect(() => {
    if (!isFocused) return;
    (async () => {
      try {
        const all = await getAllCurrency();
        setCurrencies(all);
      } catch (e) {
        console.error('Currency load error', e);
      }
    })();
  }, [isFocused]);

  // Handler to capture the size of the ImageBackground container
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ width, height });
  };

  // If still loading initial data, show a spinner
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading map…</Text>
      </View>
    );
  }

  // Only display towers of types todoTower and nutritionTower
  const filtered = towers.filter(t =>
    ['todoTower', 'nutritionTower'].includes(t.type),
  );

  return (
    <View style={styles.container}>
      <ImageBackground
        source={MAP_BG}
        style={styles.map}
        imageStyle={styles.mapImage}
        resizeMode="cover"
        onLayout={onLayout} // measure container size
      >
        {
          // Only render hit areas once we know the layout
          layout &&
            filtered.map(t => {
              const area = HIT_AREAS[t.type as keyof typeof HIT_AREAS];

              // Compute how the image is scaled within the view
              const viewRatio = layout.width / layout.height;
              let renderedWidth: number;
              let renderedHeight: number;
              let offsetX = 0;
              let offsetY = 0;

              if (viewRatio > IMG_RATIO) {
                // View is wider than image ratio: fit by height
                renderedHeight = layout.height;
                renderedWidth = renderedHeight * IMG_RATIO;
                offsetX = (layout.width - renderedWidth) / 2;
              } else {
                // View is taller or equal: fit by width
                renderedWidth = layout.width;
                renderedHeight = renderedWidth / IMG_RATIO;
                offsetY = (layout.height - renderedHeight) / 2;
              }

              // Convert percent-based area to absolute pixels
              const left = offsetX + (area.x / 100) * renderedWidth;
              const top = offsetY + (area.y / 100) * renderedHeight;
              const width = (area.w / 100) * renderedWidth;
              const height = (area.h / 100) * renderedHeight;

              // Badge dimensions and margin above the hitbox
              const BADGE_W = 100;
              const BADGE_H = 40;
              const BADGE_MARGIN_Y = 30;

              // Center the badge horizontally and place it above the hit area
              const badgeLeft = left + width / 2 - BADGE_W / 2;
              const badgeTop = top - BADGE_H / 2 - BADGE_MARGIN_Y;

              // Determine which currency index to use: 1 => todoTower, 2 => nutritionTower
              const currencyId = t.type === 'nutritionTower' ? 2 : 1;
              const count = currencies[currencyId - 1] ?? 0;

              // Icon wählen
              const iconName = currencyId === 2 ? NutritionIcon : RegularIcon;

              return (
                <React.Fragment key={t.id}>
                  {/* Transparent hitbox for touch handling */}
                  <TouchableOpacity
                    style={[
                      styles.hitBox,
                      {
                        left,
                        top,
                        width,
                        height,
                      },
                    ]}
                    onPress={() =>
                      // Navigate to the tower screen with params
                      router.push(
                        `/game/${t.id}?from=map&towerType=${t.type}&currencyId=${currencyId}`,
                      )
                    }
                  />

                  <View
                    style={[
                      styles.currencyBadge,
                      {
                        left: badgeLeft,
                        top: badgeTop,
                        width: BADGE_W,
                        height: BADGE_H,
                      },
                    ]}
                  >
                    <Image source={iconName} style={styles.currencyIcon} />
                    <Text style={styles.badgeText}>{count}</Text>
                  </View>
                </React.Fragment>
              );
            })
        }

        {/* Floating action button for context-specific actions */}
        <ContextualFab />
      </ImageBackground>
    </View>
  );
}

// Styles for the MapScreen components
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { flex: 1, position: 'relative' },
  mapImage: {},
  hitBox: { position: 'absolute' },
  currencyIcon: {
    width: 26,
    height: 26,
    marginLeft: 2,
    marginRight: 4,
  },
  currencyBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#b58863',
    borderRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#000',
  },
  badgeText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 4,
  },
});
