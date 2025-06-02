// src/components/Navigation/ContextualFab.tsx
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

  // Determine default icon and onPress
  let icon = 'map';
  let onPress = () => router.back();

  if (segments.includes('map')) {
    icon = 'home';
    onPress = () => router.push('/');
  } else if (from === 'module' && moduleRoute && towerType) {
    icon = emojiMap[towerType] || 'star';
    onPress = () => router.push(moduleRoute);
  }

  // If current route includes "buyMenu", override to Eiffel Tower icon
  if (segments.includes('buyMenu')) {
    icon = 'eiffel-tower';
    onPress = () => router.back();
  }

  return <FAB icon={icon} style={styles.fab} onPress={onPress} />;
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#48f',
  },
});
