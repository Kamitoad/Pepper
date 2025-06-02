// app/game/buyMenu.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Button } from 'react-native-paper'; // Import Button component
import { useLocalSearchParams } from 'expo-router'; // Import for reading query params
import {
  getFurnitureBuyMenu,
  getInventoryCounts,
  putItemInventory,
  checkCurrency,
} from '../../../src/services/furniture'; // Import our furniture service functions
import { FurnitureTemplate } from '../../../src/models/Furniture'; // Import the FurnitureTemplate interface
import ContextualFab from '../../../src/components/Navigation/ContextualFab';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay'; // Import the CurrencyDisplay component

export default function BuyMenu() {
  const [furnitures, setFurnitures] = useState<FurnitureTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [inventoryCounts, setInventoryCounts] = useState<
    Record<string, number>
  >({});
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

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

  let currencyId: number;
  switch (towerData?.type) {
    case 'todoTower':
      currencyId = 1;
      break;
    case 'nutritionTower':
      currencyId = 2;
      break;
    case 'mentalHealthTower':
      currencyId = 3;
      break;
    default:
      currencyId = 1;
  }

  useEffect(() => {
    // When this component mounts, fetch the furniture templates and their inventory counts
    async function fetchAndSet() {
      try {
        const data = await getFurnitureBuyMenu(
          towerData?.type || 'nutritionFloor',
        );
        setFurnitures(data);

        // Extract all furniture IDs into an array
        const ids = data.map(item => item.id);
        // Fetch inventory counts for the current user
        const counts = await getInventoryCounts(ids);
        setInventoryCounts(counts);
      } catch (err) {
        // If an error occurs, store the message
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }

    fetchAndSet();
  }, [towerData]);

  async function buyItem(item: FurnitureTemplate) {
    try {
      const hasEnough = await checkCurrency(item.price, item.type);
      if (!hasEnough) {
        // English comment: Show an alert if the user does not have enough currency
        Alert.alert(
          'Zu wenig Geld',
          'Du hast zu wenig Geld um das Item zu kaufen.',
          [{ text: 'OK' }],
        );
        return;
      }

      // English comment: Deduct currency and add item to inventory
      await putItemInventory(item.id);

      // English comment: Trigger CurrencyDisplay animation by bumping refreshTrigger
      setRefreshTrigger(prev => prev + 1);

      // English comment: After purchase, re-fetch the counts for this single item
      const newCounts = await getInventoryCounts([item.id]);
      setInventoryCounts(prev => ({
        ...prev,
        [item.id]: newCounts[item.id] || 0,
      }));
    } catch (err) {
      console.error('Error purchasing furniture:', (err as Error).message);
    }
  }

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
        <CurrencyDisplay
          currencyId={currencyId}
          refreshTrigger={refreshTrigger}
        />
        {furnitures.map(item => (
          <View key={item.id} style={styles.itemContainer}>
            <Text style={styles.itemName}>
              {item.name}{' '}
              <Text style={styles.countText}>
                ({inventoryCounts[item.id] || 0})
              </Text>
              <Text style={styles.countText}> (Preis: {item.price || 0})</Text>
            </Text>
            <Button
              mode="outlined"
              onPress={() => buyItem(item)}
              style={styles.itemButton}
            >
              Kaufen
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
    flexWrap: 'wrap',
  },
  countText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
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
