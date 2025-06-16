import AsyncStorage from '@react-native-async-storage/async-storage';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from './nutritionPlannerUtils';

const userIngredientsKey = 'userIngredientDataAll';

/** Adds ingredients from one recipe to the shopping list */
export const addItemToShoppingList = async (
  item: NutritionPlanItem,
): Promise<void> => {
  const current = aggregateIngredients([item]);

  const rawStored = await AsyncStorage.getItem(userIngredientsKey);
  let existing: AggregatedIngredient[] = [];

  if (rawStored) {
    const parsed = JSON.parse(rawStored);
    if (Array.isArray(parsed)) {
      existing = parsed;
    }
  }

  // merge quantities by ingredient name & unit
  const map: Record<string, Record<string, number>> = {};
  existing.forEach(i => {
    map[i.name] = { ...i.quantities };
  });
  current.forEach(i => {
    if (!map[i.name]) map[i.name] = {};
    Object.entries(i.quantities).forEach(([unit, qty]) => {
      map[i.name][unit] = (map[i.name][unit] || 0) + qty;
    });
  });

  const merged: AggregatedIngredient[] = Object.entries(map).map(
    ([name, quantities]) => ({ name, quantities }),
  );

  await AsyncStorage.setItem(userIngredientsKey, JSON.stringify(merged));
};

/** Adds ingredients from multiple recipes to the shopping list in one go */
export const addItemsToShoppingList = async (
  items: NutritionPlanItem[],
): Promise<void> => {
  // aggregate all selected recipes at once
  const current = aggregateIngredients(items);

  const rawStored = await AsyncStorage.getItem(userIngredientsKey);
  let existing: AggregatedIngredient[] = [];

  if (rawStored) {
    const parsed = JSON.parse(rawStored);
    if (Array.isArray(parsed)) {
      existing = parsed;
    }
  }

  // merge quantities by ingredient name & unit
  const map: Record<string, Record<string, number>> = {};
  existing.forEach(i => {
    map[i.name] = { ...i.quantities };
  });
  current.forEach(i => {
    if (!map[i.name]) map[i.name] = {};
    Object.entries(i.quantities).forEach(([unit, qty]) => {
      map[i.name][unit] = (map[i.name][unit] || 0) + qty;
    });
  });

  const merged: AggregatedIngredient[] = Object.entries(map).map(
    ([name, quantities]) => ({ name, quantities }),
  );

  await AsyncStorage.setItem(userIngredientsKey, JSON.stringify(merged));
};
