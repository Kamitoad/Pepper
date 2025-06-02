// app/game/buyMenu.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Button } from 'react-native-paper'; // Import Button component
import { useLocalSearchParams } from 'expo-router'; // Import for reading query params
import { getFurnitureBuyMenu } from '../../../src/services/getFurniture'; // Import our Supabase-fetch function
import { FurnitureTemplate } from '../../../src/models/Furniture'; // Import the FurnitureTemplate interface
import ContextualFab from '../../../src/components/Navigation/ContextualFab'; // Import the ContextualFab component

export default function BuyMenu() {
  const [furnitures, setFurnitures] = useState<FurnitureTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const params = useLocalSearchParams<{ tower?: string }>();
  const rawTower = params.tower;

  const towerData: {
    id: string;
    name: string;
    created_at: string;
    pos_x: number;
    pos_y: number;
    type: string;
  } | null = React.useMemo(() => {
    if (!rawTower) return null;
    try {
      // parse the serialized JSON from params
      return JSON.parse(rawTower);
    } catch {
      return null;
    }
  }, [rawTower]);

  useEffect(() => {
    // When this component mounts, fetch the nutrition-floor templates
    async function fetchAndSet() {
      try {
        // Pass towerData?.type to filter by type if available
        const data = await getFurnitureBuyMenu(
          towerData?.type || 'nutritionFloor',
        );
        setFurnitures(data);
      } catch (err) {
        // If an error occurs, store the message
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }

    fetchAndSet();
  }, [towerData]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.message}>Loading furniture templates…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.flexContainer}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Buy Menu</Text>
        {furnitures.map(item => (
          <View key={item.id} style={styles.itemContainer}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Button
              mode="outlined"
              onPress={() => {
                // Log the selected furniture item when button is pressed
                console.log('Selected furniture:', item);
              }}
              style={styles.itemButton}
            >
              Select
            </Button>
          </View>
        ))}
      </ScrollView>
      <ContextualFab />
    </View>
  );
}

const styles = StyleSheet.create({
  flexContainer: {
    flex: 1, // Ensure container can host absolutely positioned FAB
    backgroundColor: '#fff',
  },
  container: {
    padding: 16,
    backgroundColor: '#fff', // White background
  },
  center: {
    flex: 1,
    backgroundColor: '#fff', // White background
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  message: {
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5', // Light gray background for each item
  },
  itemName: {
    fontSize: 16,
    flex: 1,
  },
  itemButton: {
    marginLeft: 12,
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
  },
});
