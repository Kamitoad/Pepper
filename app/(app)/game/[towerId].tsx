import React from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FAB } from 'react-native-paper';
import { useAuth } from '../../../src/services/Auth';

import { useTowerData } from '../../../src/hooks/useTowerData';
import { Floor } from '../../../src/components/game/floor';
import {
  gameStyles,
  TOWER_WIDTH,
  FLOOR_HEIGHT,
  GROUND_HEIGHT,
} from '../../../src/styles/gameStyles';
import ContextualFab from '../../../src/components/Navigation/ContextualFab';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';

export default function GameScreen() {
  const router = useRouter();
  const { towerId } = useLocalSearchParams<{ towerId: string }>();
  const { currencyId } = useLocalSearchParams<{ currencyId: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;

  const { tower, floors, loading, error } = useTowerData(towerId, userId);
  const displayedFloors = React.useMemo(() => [...floors].reverse(), [floors]);

  if (loading) {
    return (
      <View style={gameStyles.center}>
        <ActivityIndicator size="large" />
        <Text>Lade deinen Tower…</Text>
      </View>
    );
  }
  if (error || !tower) {
    return (
      <View style={gameStyles.center}>
        <Text style={gameStyles.error}>Tower nicht gefunden.</Text>
        <FAB icon="arrow-left" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={gameStyles.container}>
      {/* Row for top-right currency display */}
      <View style={styles.topRow}>
        <CurrencyDisplay
          currencyId={Number(currencyId)} // convert from string to number
          style={{}}
        />
      </View>
      <ScrollView
        style={gameStyles.scroll}
        contentContainerStyle={gameStyles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[gameStyles.tree, gameStyles.treeLeft]}>🌳</Text>
        <Text style={[gameStyles.tree, gameStyles.treeRight]}>🌲</Text>

        <View style={[gameStyles.towerContainer, { width: TOWER_WIDTH }]}>
          {displayedFloors.map(fl => (
            <Floor
              key={fl.id}
              floor={fl}
              width={TOWER_WIDTH}
              height={FLOOR_HEIGHT}
            />
          ))}

          <View
            style={[
              gameStyles.ground,
              { width: TOWER_WIDTH + 20, height: GROUND_HEIGHT },
            ]}
          >
            <Text style={gameStyles.groundText}>🌍 Boden</Text>
          </View>
        </View>
      </ScrollView>
      <ContextualFab />
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    width: '100%', // full width of container
    flexDirection: 'row', // horizontal layout
    justifyContent: 'flex-end', // align children to the right
    padding: 16, // optional padding
    position: 'absolute', // overlay above ScrollView
    top: 0, // oben
    zIndex: 1, // ensure it's on top
  },
});
