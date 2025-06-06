// shoppingList.tsx
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View, Text } from 'react-native';
import {
  Checkbox,
  List,
  Provider as PaperProvider,
  Button as PaperButton,
  DefaultTheme,
} from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AggregatedIngredient } from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
    background: '#FFFFFF',
  },
};

export default function ShoppingListPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ items: string }>();
  const rawItems = params.items;
  let items: AggregatedIngredient[] = [];

  try {
    items = JSON.parse(rawItems) as AggregatedIngredient[];
  } catch (error) {
    console.error('Failed to parse shopping list params:', error);
    items = [];
  }

  // Track which ingredients have been checked off
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
      items.reduce((acc, item) => {
        acc[item.name] = false;
        return acc;
      }, {} as Record<string, boolean>),
  );

  // Toggle checked state for a given ingredient
  const onToggle = (name: string) => {
    setChecked(prev => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  return (
      <PaperProvider theme={theme}>
        <ScrollView contentContainerStyle={styles.container}>
          <List.Section>
            <List.Subheader style={styles.header}>Einkaufsliste</List.Subheader>
            {items.map(item => {
              // Format all units and amounts into a single string
              const quantityText = Object.entries(item.quantities)
                  .map(([unit, amount]) => `${amount} ${unit}`)
                  .join(', ');

              return (
                  <View key={item.name} style={styles.itemRow}>
                    <Checkbox
                        status={checked[item.name] ? 'checked' : 'unchecked'}
                        onPress={() => onToggle(item.name)}
                    />
                    <View style={styles.textContainer}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemQuantity}>{quantityText}</Text>
                    </View>
                  </View>
              );
            })}
            <PaperButton
                mode="text"
                onPress={() => router.back()}
                style={styles.backButton}
                labelStyle={styles.backLabel}
            >
              Zurück
            </PaperButton>
          </List.Section>
        </ScrollView>
      </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: '#FFFFFF',
  },
  header: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  textContainer: {
    marginLeft: 8,
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    color: '#000000',
    marginBottom: 2,
  },
  itemQuantity: {
    fontSize: 14,
    color: '#333333',
  },
  backButton: {
    marginTop: 16,
    alignSelf: 'center',
  },
  backLabel: {
    color: '#000000',
  },
});
