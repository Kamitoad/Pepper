// src/services/nutritionPlanner/nutritionPlannerUtils.ts

import { supabase } from '../../utils/supabase';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';

export interface AggregatedIngredient {
  name: string;
  quantities: Record<string, number>;
}

/**
 * Aggregates ingredients from multiple plan items.
 * Returns a list of ingredients with summed quantities per unit.
 */
export function aggregateIngredients(
  planItems: NutritionPlanItem[],
): AggregatedIngredient[] {
  const aggregationMap: Map<string, Map<string, number>> = new Map();

  for (const item of planItems) {
    for (const ing of item.ingredients) {
      // parse quantity into number and unit, fallback to count=1 if parsing fails
      const raw = ing.quantity.trim();
      const [amtStr, ...unitParts] = raw.split(' ');
      const parsed = parseFloat(amtStr.replace(',', '.'));

      let amount: number;
      let unit: string;
      if (!isNaN(parsed) && unitParts.length > 0) {
        amount = parsed;
        unit = unitParts.join(' ').trim();
      } else {
        amount = 1;
        unit = raw;
      }

      if (!aggregationMap.has(ing.name)) {
        aggregationMap.set(ing.name, new Map());
      }
      const unitMap = aggregationMap.get(ing.name)!;
      const prev = unitMap.get(unit) ?? 0;
      unitMap.set(unit, prev + amount);
    }
  }

  const result: AggregatedIngredient[] = [];
  for (const [name, unitMap] of aggregationMap) {
    const quantities: Record<string, number> = {};
    for (const [unit, total] of unitMap) {
      quantities[unit] = total;
    }
    result.push({ name, quantities });
  }

  return result;
}

/**
 * Fetches the current user's questionnaire responses.
 * Returns null if no data is found or on error.
 */
export async function getQuestionnaire(): Promise<Record<string, any> | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('question_responses')
    .eq('profile_id', user.id)
    .single();

  if (error) {
    console.error('Error fetching questionnaire:', error);
    return null;
  }

  return data;
}

export interface SavedPlan {
  plan: { meal_plan: NutritionPlanItem[] };
  threadId: string;
}

/**
 * Retrieves the saved nutrition plan and thread ID from the user's profile.
 * Returns null if no plan or thread ID is set.
 */
export async function getSavedNutritionPlan(): Promise<SavedPlan | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('nutrition_plan, nutrition_thread_id')
    .eq('profile_id', user.id)
    .single();

  if (error) {
    console.error('Error loading nutrition plan:', error);
    throw error;
  }

  if (!data?.nutrition_plan || !data.nutrition_thread_id) {
    return null;
  }

  return {
    plan: data.nutrition_plan,
    threadId: data.nutrition_thread_id,
  };
}

/**
 * Saves the generated or edited nutrition plan and thread ID to the user's profile.
 */
export async function saveNutritionPlan(
  nutritionPlan: Record<string, any>,
  threadId: string,
): Promise<void> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      nutrition_plan: nutritionPlan,
      nutrition_thread_id: threadId,
    })
    .eq('profile_id', user.id);

  if (error) {
    console.error('Error saving nutrition plan:', error);
    throw error;
  }
}
