import { supabase } from '../../utils/supabase';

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
    .update({ nutrition_plan: nutritionPlan })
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
