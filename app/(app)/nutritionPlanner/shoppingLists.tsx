// app/shoppingLists.tsx
import React from 'react';
import { View, StyleSheet, FlatList, Dimensions } from 'react-native';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import ShoppingListCard from '../../../src/components/NutritionPlanner/ShoppingListCard';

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
  const params = useLocalSearchParams<{ plan: string }>();
  const raw = params.plan!;
  let plan: NutritionPlanItem[] = [];
  try {
    plan = JSON.parse(raw);
  } catch {
    plan = [];
  }

  // 1. gesamte Einkaufsliste
  const allList: AggregatedIngredient[] = aggregateIngredients(plan);
  // 2. pro Rezept einzelne Liste
  const perRecipe = plan.map(r => ({
    title: r.title,
    items: aggregateIngredients([r]),
  }));

  // kombiniere: erstes Element = Gesamt, dann jeweils pro Rezept
  const cards = [
    { id: 'all', title: 'Gesamte Einkaufsliste', items: allList },
    ...perRecipe.map((r, idx) => ({
      id: `r${idx}`,
      title: r.title,
      items: r.items,
    })),
  ];

  const { width } = Dimensions.get('window');
  const margin = 16;
  const cardWidth = width - margin * 2;

  return (
    <PaperProvider theme={theme}>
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
                items={item.items}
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
    justifyContent: 'center',
  },
});
