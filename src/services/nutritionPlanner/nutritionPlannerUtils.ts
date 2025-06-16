import { supabase } from '../../utils/supabase';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';

export interface AggregatedIngredient {
  name: string;
  quantities: Record<string, number>;
}

/**
 * Takes an array of NutritionPlanItem objects and returns a list of ingredients
 * aggregated by name and unit. Quantities are summed when the unit matches.
 */
export function aggregateIngredients(
  planItems: NutritionPlanItem[],
): AggregatedIngredient[] {
  // Map<ingredientName, Map<unit, totalAmount>>
  const aggregationMap: Map<string, Map<string, number>> = new Map();

  for (const item of planItems) {
    for (const ing of item.ingredients) {
      // Try to parse quantity into a number and unit.
      // Example formats: "2 cups", "150 g", "3 tbsp"
      const rawQuantity = ing.quantity.trim();
      const [amountStr, ...unitParts] = rawQuantity.split(' ');
      const parsedAmount = parseFloat(amountStr.replace(',', '.'));
      let amount: number;
      let unit: string;

      if (!isNaN(parsedAmount) && unitParts.length > 0) {
        amount = parsedAmount;
        unit = unitParts.join(' ').trim();
      } else {
        // Fallback: treat entire rawQuantity as unit, with a count of 1
        amount = 1;
        unit = rawQuantity;
      }

      if (!aggregationMap.has(ing.name)) {
        aggregationMap.set(ing.name, new Map());
      }

      const unitMap = aggregationMap.get(ing.name)!;
      const existingAmount = unitMap.get(unit) ?? 0;
      unitMap.set(unit, existingAmount + amount);
    }
  }

  // Convert to array of AggregatedIngredient
  const result: AggregatedIngredient[] = [];
  for (const [name, unitMap] of aggregationMap.entries()) {
    const quantities: Record<string, number> = {};
    for (const [unit, totalAmt] of unitMap.entries()) {
      quantities[unit] = totalAmt;
    }
    result.push({ name, quantities });
  }

  return result;
}

export async function getQuestionnaire(): Promise<Record<string, any> | null> {
  // Fetch the authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  // Replace 'questionnaire' with the actual table name if different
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

/**
 * Saves the generated nutrition plan (JSON object) to the "profiles" table
 * under the "nutrition_plan" (jsonb) column.
 *
 * @param nutritionPlan The JSON object that should be saved as the nutrition plan.
 * @returns Promise<void> – throws an exception on error.
 */
export async function saveNutritionPlan(
  nutritionPlan: Record<string, any>,
  threadId: string,
): Promise<void> {
  // 1. Fetch the authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  // 2. Update the "nutrition_plan" field in the "profiles" table
  const { error } = await supabase
    .from('profiles')
    .update({ nutrition_plan: nutritionPlan, nutrition_thread_id: threadId })
    .eq('profile_id', user.id);

  if (error) {
    console.error('Fehler beim Speichern des Ernährungsplans:', error);
    throw error;
  }

}

export async function getSavedNutritionPlan(): Promise<Record<
  string,
  any
> | null> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('nutrition_plan')
    .eq('profile_id', user.id)
    .single();

  if (error) {
    console.error('Fehler beim Laden des Ernährungsplans:', error);
    throw error;
  }

  // If no nutrition_plan is set, return null
  return data?.nutrition_plan ?? null;
}
