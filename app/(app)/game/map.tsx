import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ImageBackground,
  LayoutChangeEvent, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/utils/supabase';
import { Tower } from '../../../src/models/Tower';
import ContextualFab from '../../../src/components/Navigation/ContextualFab';

// neu:
import {getAllCurrency} from "../../../src/services/currency";
import { IconButton } from 'react-native-paper';

const MAP_BG = require('../../../src/assets/backgrounds/mapBackground.jpg');

const IMAGE_WIDTH = 600;
const IMAGE_HEIGHT = 1900;
const IMG_RATIO = IMAGE_WIDTH / IMAGE_HEIGHT;
const NutritionIcon = require('../../../src/assets/icons/nutrition.png');
const RegularIcon  = require('../../../src/assets/icons/regular.png');

const HIT_AREAS: Record<'todoTower' | 'nutritionTower', { x: number; y: number; w: number; h: number }> = {
  todoTower:      { x: -19.0, y: 45.5, w: 51.0, h: 30.0 },
  nutritionTower: { x: 89.0, y: 32.5, w: 40.0, h: 28.5 },
};

export default function MapScreen() {
  const [towers, setTowers] = useState<Tower[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  const [currencies, setCurrencies] = useState<number[]>([0, 0]); // index 0 = todo (Geldsack), 1 = nutrition (Apple)
  const router = useRouter();

  useEffect(() => {
    // läd Türme
    (async () => {
      const { data, error } = await supabase
          .from('towers')
          .select('*')
          .order('created_at', { ascending: true });
      if (error) console.error('MapScreen Supabase error:', error);
      else setTowers(data);
      setLoading(false);
    })();

    // läd Currencies
    (async () => {
      try {
        const all = await getAllCurrency();
        // wir erwarten [amount1, amount2, ...] aufsteigend nach currency_id
        setCurrencies(all);
      } catch (e) {
        console.error('Currency load error', e);
      }
    })();
  }, []);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ width, height });
  };

  if (loading) {
    return (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text>Lade Karte…</Text>
        </View>
    );
  }

  const filtered = towers.filter(t => ['todoTower', 'nutritionTower'].includes(t.type));

  return (
      <View style={styles.container}>
        <ImageBackground
            source={MAP_BG}
            style={styles.map}
            imageStyle={styles.mapImage}
            resizeMode="cover"
            onLayout={onLayout}
        >
          {layout && filtered.map(t => {
            const area = HIT_AREAS[t.type as keyof typeof HIT_AREAS];
            // → Bild-Scaling wie gehabt
            const viewRatio = layout.width / layout.height;
            let renderedWidth: number;
            let renderedHeight: number;
            let offsetX = 0;
            let offsetY = 0;
            if (viewRatio > IMG_RATIO) {
              renderedHeight = layout.height;
              renderedWidth = renderedHeight * IMG_RATIO;
              offsetX = (layout.width - renderedWidth) / 2;
            } else {
              renderedWidth = layout.width;
              renderedHeight = renderedWidth / IMG_RATIO;
              offsetY = (layout.height - renderedHeight) / 2;
            }
            const left   = offsetX + (area.x / 100) * renderedWidth;
            const top    = offsetY + (area.y / 100) * renderedHeight;
            const width  = (area.w / 100) * renderedWidth;
            const height = (area.h / 100) * renderedHeight;

            // Badge-Größe
            const BADGE_W = 100;
            const BADGE_H = 40;
            const BADGE_MARGIN_Y = 30; // mehr horizontaler Abstand zum Hitbox-Rand

            // zentriert oberhalb des Turms
            const badgeLeft = left + width / 2 - BADGE_W / 2;
            const badgeTop  = top - BADGE_H / 2 - BADGE_MARGIN_Y;

            // Währungs-Index: currency_id=1 → index0, currency_id=2→index1
            const currencyId = t.type === 'nutritionTower' ? 2 : 1;
            const count = currencies[currencyId - 1] ?? 0;

            // Icon wählen
            const iconName = currencyId === 2 ? NutritionIcon : RegularIcon;

            return (
                <React.Fragment key={t.id}>
                  <TouchableOpacity
                      style={[
                        styles.hitBox,
                        {
                          left, top, width, height,
                          backgroundColor: t.type === 'todoTower'
                              ? 'rgba(255,0,0,0.3)'
                              : 'rgba(0,0,255,0.3)',
                        }
                      ]}
                      onPress={() =>
                          router.push(
                              `/game/${t.id}?from=map&towerType=${t.type}&currencyId=${currencyId}`
                          )
                      }
                  />

                  <View style={[
                    styles.currencyBadge,
                    { left: badgeLeft, top: badgeTop, width: BADGE_W, height: BADGE_H }
                  ]}>
                    <Image
                      source={iconName}
                      style={styles.currencyIcon}
                    />
                    <Text style={styles.badgeText}>{count}</Text>
                  </View>
                </React.Fragment>
            );
          })}

          <ContextualFab />
        </ImageBackground>
      </View>
  );
}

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
