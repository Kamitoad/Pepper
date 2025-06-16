// src/services/nutritionPlanner/shoppingList.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from './nutritionPlannerUtils';

const KEY = 'userIngredientDataAll';

interface ShoppingListData {
  items: AggregatedIngredient[];
  recipeKeys: string[];
}

/** Load shopping list data including ingredients and associated recipe keys */
export async function loadShoppingList(): Promise<ShoppingListData> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    return { items: [], recipeKeys: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    // support legacy format (array of AggregatedIngredient)
    if (Array.isArray(parsed)) {
      return { items: parsed as AggregatedIngredient[], recipeKeys: [] };
    }
    return parsed as ShoppingListData;
  } catch {
    return { items: [], recipeKeys: [] };
  }
}

/** Save shopping list data */
export async function saveShoppingList(data: ShoppingListData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

/**
 * Adds ingredients from one recipe to the shopping list.
 * Associates the recipeKey with the shopping list.
 */
export const addItemToShoppingList = async (
  item: NutritionPlanItem,
): Promise<void> => {
  const recipeKey = `${item.day}-${item.title}`;
  const data = await loadShoppingList();
  if (!data.recipeKeys.includes(recipeKey)) {
    data.recipeKeys.push(recipeKey);
  }

  const current = aggregateIngredients([item]);
  const map: Record<string, Record<string, number>> = {};

  data.items.forEach(i => {
    map[i.name] = { ...i.quantities };
  });

  current.forEach(i => {
    if (!map[i.name]) map[i.name] = {};
    Object.entries(i.quantities).forEach(([unit, qty]) => {
      map[i.name][unit] = (map[i.name][unit] || 0) + qty;
    });
  });

  data.items = Object.entries(map).map(([name, quantities]) => ({
    name,
    quantities,
  }));

  await saveShoppingList(data);
};

/**
 * Adds ingredients from multiple recipes to the shopping list.
 * Associates each recipeKey with the shopping list.
 */
export const addItemsToShoppingList = async (
  items: NutritionPlanItem[],
): Promise<void> => {
  const recipeKeys = items.map(item => `${item.day}-${item.title}`);
  const data = await loadShoppingList();
  recipeKeys.forEach(key => {
    if (!data.recipeKeys.includes(key)) {
      data.recipeKeys.push(key);
    }
  });

  const current = aggregateIngredients(items);
  const map: Record<string, Record<string, number>> = {};

  data.items.forEach(i => {
    map[i.name] = { ...i.quantities };
  });

  current.forEach(i => {
    if (!map[i.name]) map[i.name] = {};
    Object.entries(i.quantities).forEach(([unit, qty]) => {
      map[i.name][unit] = (map[i.name][unit] || 0) + qty;
    });
  });

  data.items = Object.entries(map).map(([name, quantities]) => ({
    name,
    quantities,
  }));

  await saveShoppingList(data);
};

/** Clears the entire shopping list including recipes */
export const clearShoppingList = async (): Promise<void> => {
  await AsyncStorage.removeItem(KEY);
};
