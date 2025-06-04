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
 * Speichert den erzeugten Ernährungsplan (JSON-Objekt) in der "profiles"-Tabelle
 * unter der Spalte "nutrition_plan" (jsonb).
 *
 * @param nutritionPlan Das JSON-Objekt, das als Ernährungsplan gespeichert werden soll.
 * @returns Promise<void> – wirft im Fehlerfall eine Exception.
 */
export async function saveNutritionPlan(
    nutritionPlan: Record<string, any>
): Promise<void> {
    // 1. Authentifizierten Nutzer abfragen
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('User not authenticated');
    }

    // 2. In der "profiles"-Tabelle das Feld "nutrition_plan" updaten
    const { error } = await supabase
        .from('profiles')
        .update({ nutrition_plan: nutritionPlan })
        .eq('profile_id', user.id);

    if (error) {
        console.error('Fehler beim Speichern des Ernährungsplans:', error);
        throw error;
    }
}


export async function getSavedNutritionPlan(): Promise<Record<string, any> | null> {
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

    // Falls kein nutrition_plan gesetzt ist, zurückgeben wir null
    return data?.nutrition_plan ?? null;
}