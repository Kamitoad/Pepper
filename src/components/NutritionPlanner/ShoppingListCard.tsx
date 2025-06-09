import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import {
  Checkbox,
  Card,
  Title,
  DefaultTheme,
  Provider as PaperProvider,
  Button,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AggregatedIngredient } from '../../services/nutritionPlanner/nutritionPlannerUtils';

interface Props {
  listId: string;
  title: string;
  items: AggregatedIngredient[];
  onClear?: () => void;
}

const STORAGE_PREFIX = 'USER_SHOPPING_LIST_';
const INGREDIENT_PREFIX = 'USER_INGREDIENT_DATA_';

// App-specific theme override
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

export default function ShoppingListCard({
  listId,
  title,
  items = [],
  onClear,
}: Props) {
  const storageKey = STORAGE_PREFIX + listId;
  const ingredientKey = INGREDIENT_PREFIX + listId;
  const { height } = useWindowDimensions();

  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [visibleItems, setVisibleItems] = useState<AggregatedIngredient[]>([]);

  // Update visible items whenever new items are passed in
  useEffect(() => {
    setVisibleItems(items);
  }, [items]);

  // Load checkbox states from local storage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            setChecked(parsed);
          }
        }
      } catch {
        // Ignore storage errors silently
      }
    })();
  }, [storageKey]);

  // Persist checkbox states to local storage when updated
  useEffect(() => {
    AsyncStorage.setItem(storageKey, JSON.stringify(checked)).catch(
      console.error,
    );
  }, [storageKey, checked]);

  // Toggle checkbox for a specific ingredient
  const toggle = (name: string) => {
    setChecked(prev => ({ ...prev, [name]: !prev[name] }));
  };

  // Clear the shopping list and associated checkbox states
  const clearList = async () => {
    await AsyncStorage.removeItem(ingredientKey);
    await AsyncStorage.removeItem(storageKey);
    setChecked({});
    setVisibleItems([]);
    if (onClear) onClear();
  };

  const maxHeight = height * 0.6;

  return (
    <PaperProvider theme={theme}>
      <Card style={styles.card}>
        <Card.Content style={styles.cardContent}>
          <Title style={styles.title}>{title}</Title>
          {visibleItems.length === 0 ? (
            <Text style={styles.emptyMessage}>
              deine Einkaufsliste ist leer
            </Text>
          ) : (
            <>
              <ScrollView
                style={[styles.list, { maxHeight }]}
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator
              >
                {visibleItems.map(i => {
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
                        <Text
                          style={styles.name}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {i.name}
                        </Text>
                        <Text
                          style={styles.qty}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {qty}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
              {listId === 'user' && (
                <Button
                  mode="outlined"
                  onPress={clearList}
                  style={styles.clearButton}
                  color="#000000"
                >
                  Liste leeren
                </Button>
              )}
            </>
          )}
        </Card.Content>
      </Card>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    alignSelf: 'center',
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderRadius: 12,
    elevation: 2,
  },
  cardContent: {
    paddingBottom: 8,
  },
  title: {
    color: '#000000',
    marginBottom: 8,
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyMessage: {
    color: '#666666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 24,
  },
  list: {
    flexGrow: 0,
  },
  scrollContainer: {
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingRight: 8,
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
  clearButton: {
    marginTop: 8,
    alignSelf: 'center',
    borderColor: '#000000',
  },
});
