// src/components/NutritionPlanner/ShoppingListCard.tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Dimensions } from 'react-native';
import {
  Checkbox,
  Card,
  Title,
  DefaultTheme,
  Provider as PaperProvider,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AggregatedIngredient } from '../../services/nutritionPlanner/nutritionPlannerUtils';

interface Props {
  listId: string;
  title: string;
  items: AggregatedIngredient[];
}

const STORAGE_PREFIX = 'SHOPPING_CARD_';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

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

export default function ShoppingListCard({ listId, title, items }: Props) {
  const storageKey = STORAGE_PREFIX + listId;
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(storageKey);
      let parsed: Record<string, boolean> = {};
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {}
      }
      const init: Record<string, boolean> = {};
      items.forEach(i => {
        init[i.name] = parsed[i.name] ?? false;
      });
      setChecked(init);
    })();
  }, [storageKey, items]);

  useEffect(() => {
    AsyncStorage.setItem(storageKey, JSON.stringify(checked)).catch(
      console.error,
    );
  }, [storageKey, checked]);

  const toggle = (name: string) => {
    setChecked(prev => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <PaperProvider theme={theme}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>{title}</Title>
          <ScrollView
            style={styles.listContainer}
            contentContainerStyle={styles.listContent}
          >
            {items.map(i => {
              const qty = Object.entries(i.quantities)
                .map(([u, a]) => `${a} ${u}`)
                .join(', ');
              return (
                <View key={i.name} style={styles.row}>
                  <Checkbox
                    status={checked[i.name] ? 'checked' : 'unchecked'}
                    onPress={() => toggle(i.name)}
                  />
                  <View style={styles.texts}>
                    <Text style={styles.name}>{i.name}</Text>
                    <Text style={styles.qty}>{qty}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Card.Content>
      </Card>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '90%',
    alignSelf: 'center',
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    maxHeight: SCREEN_HEIGHT - 32,
  },
  title: {
    color: '#000000',
    marginBottom: 8,
  },
  listContainer: {
    flexGrow: 0,
  },
  listContent: {
    paddingBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  texts: {
    marginLeft: 8,
    flex: 1,
  },
  name: {
    fontSize: 16,
    color: '#000000',
  },
  qty: {
    fontSize: 14,
    color: '#333333',
  },
});
