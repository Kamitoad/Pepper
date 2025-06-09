import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Dimensions } from 'react-native';
import {
  Provider as PaperProvider,
  Appbar,
  DefaultTheme,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import ShoppingListCard from '../../../src/components/NutritionPlanner/ShoppingListCard';
import { usePurchased } from '../../../src/hooks/usePurchased';

const INGREDIENT_DATA_KEY = 'userIngredientDataAll';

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

export default function ShoppingListsPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ plan: string }>();
  const { purchased, toggle, clearAll } = usePurchased();

  const raw = params.plan!;
  let plan: NutritionPlanItem[] = [];
  try {
    plan = JSON.parse(raw);
  } catch {
    plan = [];
  }

  const [userList, setUserList] = useState<AggregatedIngredient[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      let active = true;

      const loadUserList = async () => {
        const rawStored = await AsyncStorage.getItem(INGREDIENT_DATA_KEY);
        if (!active) return;

        if (rawStored) {
          try {
            const parsed = JSON.parse(rawStored);
            if (Array.isArray(parsed)) {
              setUserList(parsed);
            } else {
              console.warn('Stored ingredient data is not an array:', parsed);
              setUserList([]);
            }
          } catch {
            setUserList([]);
          }
        } else {
          setUserList([]);
        }
      };

      loadUserList();

      return () => {
        active = false;
      };
    }, []),
  );

  const allList = aggregateIngredients(plan) ?? [];
  const perRecipe = plan.map(r => ({
    id: `r-${r.title}`,
    title: r.title,
    items: aggregateIngredients([r]) ?? [],
  }));

  const { width } = Dimensions.get('window');
  const margin = 0.05 * width;
  const cardWidth = 0.9 * width;

  const cards = [
    { id: 'user', title: 'Deine Einkaufsliste', items: userList ?? [] },
    { id: 'all', title: 'Gesamte Einkaufsliste', items: allList },
    ...perRecipe,
  ];

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Einkaufslisten" />
      </Appbar.Header>

      <View style={styles.container}>
        <FlatList
          data={cards}
          keyExtractor={c => c.id}
          horizontal
          pagingEnabled
          snapToInterval={cardWidth + margin * 2}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: margin }}
          renderItem={({ item }) => (
            <View style={{ width: cardWidth, marginHorizontal: margin }}>
              <ShoppingListCard
                listId={item.id}
                title={item.title}
                items={Array.isArray(item.items) ? item.items : []}
                purchased={purchased}
                toggle={toggle}
                onClear={
                  item.id === 'user'
                    ? () => {
                        setUserList([]);
                        AsyncStorage.removeItem(INGREDIENT_DATA_KEY);
                        clearAll();
                      }
                    : undefined
                }
              />
            </View>
          )}
        />
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
