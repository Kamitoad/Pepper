import React from 'react';
import { StyleSheet } from 'react-native';
import { FAB } from 'react-native-paper';
import { useRouter, useLocalSearchParams, useSegments } from 'expo-router';

const emojiMap: Record<string, string> = {
  todoTower: 'clipboard-outline',
  nutritionTower: '🍏',
  mentalHealthTower: '🧠',
};

export default function ContextualFab() {
  const router = useRouter();
  const segments = useSegments();
  const { from, towerType, moduleRoute } = useLocalSearchParams<{
    from?: string;
    towerType?: string;
    moduleRoute?: string;
  }>();

  // Default
  let icon = 'map';
  let onPress = () => router.back();
  let fabStyle: {
    backgroundColor: string;
    bottom: number;
    position: string;
    right: number;
  } = styles.fab;
  let iconColor = '#fff';

  if (segments.includes('map')) {
    icon = 'home';
    onPress = () => router.push('/');
    //@ts-ignore
    fabStyle = [styles.fab, styles.mapFab];
    iconColor = '#000';
  } else if (from === 'module' && moduleRoute && towerType) {
    icon = emojiMap[towerType] || 'star';
    onPress = () => router.push(moduleRoute);
  }
  // BuyMenu override
  if (segments.includes('buyMenu')) {
    icon = 'eiffel-tower';
    onPress = () => router.back();
  }

  return (
    <FAB
      icon={icon}
      // @ts-ignore
      style={fabStyle}
      color={iconColor}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#48f',
  },
  mapFab: {
    backgroundColor: '#d3c3b9',
    borderWidth: 3,
    borderColor: '#000',
    width: 80,
    height: 80,
    borderRadius: 42,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
});
