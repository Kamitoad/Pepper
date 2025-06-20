import { Task } from '../models/Task';
import { supabase } from '../utils/supabase';

function getDurationFactor(durationMinutes: number): number {
  const stepsOfTen = Math.floor(durationMinutes / 10);
  return stepsOfTen * 0.01;
}

function getPriorityFactor(priority): number {
  switch (priority) {
    case 'easy':
      return 1;
    case 'medium':
      return 1.25;
    case 'hard':
      return 2;
    default:
      return 1;
  }
}

function getDueDateFactor(dueDateString: string): number {
  const dueDate = new Date(dueDateString);
  if (isNaN(dueDate.getTime())) {
    console.warn(`Invalid dueDate: "${dueDateString}"`);
    return 0;
  }
  const today = new Date();
  const todayDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const dueDateOnly = new Date(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate(),
  );
  return todayDate <= dueDateOnly ? 0.05 : 0;
}

export async function addTodoCurrency(task: Task): Promise<number> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const prioFactor = getPriorityFactor(task.priority);
  const durationFactor = getDurationFactor(task.duration);
  const dueDateFactor = getDueDateFactor(task.dueDate);
  const factor = Number(
    (prioFactor + durationFactor + dueDateFactor).toFixed(2),
  );
  let delta = Math.round(100 * factor);
  console.log(task.isDone);
  if (!task.isDone) {
    delta = -delta;
  }

  const { data: existing, error: fetchError } = await supabase
    .from('user_currency')
    .select('amount')
    .eq('profile_id', user.id)
    .eq('currency_id', 1)
    .single();
  if (fetchError && fetchError.code !== 'PGRST116') {
    throw fetchError;
  }

  if (!existing) {
    const { data: inserted, error: insertError } = await supabase
      .from('user_currency')
      .insert({
        profile_id: user.id,
        currency_id: 1,
        amount: delta,
      })
      .select('amount')
      .single();
    if (insertError) {
      console.error('Insert-Fehler:', insertError);
      throw insertError;
    }
    return inserted.amount;
  } else {
    const newAmount = existing.amount + delta;
    const { data: updated, error: updateError } = await supabase
      .from('user_currency')
      .update({ amount: newAmount })
      .eq('profile_id', user.id)
      .eq('currency_id', 1)
      .select('amount')
      .single();
    if (updateError) {
      console.error('Update-Fehler:', updateError);
      throw updateError;
    }
    return updated.amount;
  }
}

export async function getCurrency(currencyType: number): Promise<number> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('user_currency')
    .select('amount')
    .eq('profile_id', user.id)
    .eq('currency_id', currencyType)
    .single();

  if (error) throw error;
  return data.amount;
}

export async function getAllCurrency(): Promise<number[]> {
  // Retrieve the authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  // Query the user_currency table for amount values, ordered by currency_id
  const { data, error } = await supabase
    .from('user_currency')
    .select('amount, currency_id')
    .eq('profile_id', user.id)
    .order('currency_id', { ascending: true });

  if (error) {
    throw error;
  }

  if (!data) {
    return [];
  }

  // Extract the amounts in sorted order
  return data.map(row => row.amount);
}

/**
 * Add nutrition currency based on cooking time.
 * Currency delta = 100 + (durationMinutes * 0.5)
 */
export async function addNutritionCurrency(
  durationMinutes: number,
): Promise<number> {
  // get the authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  // calculate how much currency to add
  const delta = Math.round(100 + durationMinutes * 0.5);

  // try to fetch existing nutrition currency record (currency_id = 2)
  const { data: existing, error: fetchError } = await supabase
    .from('user_currency')
    .select('amount')
    .eq('profile_id', user.id)
    .eq('currency_id', 2)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    throw fetchError;
  }

  if (!existing) {
    // insert new record if none exists
    const { data: inserted, error: insertError } = await supabase
      .from('user_currency')
      .insert({
        profile_id: user.id,
        currency_id: 2,
        amount: delta,
      })
      .select('amount')
      .single();
    if (insertError) {
      console.error('Insert error:', insertError);
      throw insertError;
    }
    return inserted.amount;
  } else {
    // update existing record
    const newAmount = existing.amount + delta;
    const { data: updated, error: updateError } = await supabase
      .from('user_currency')
      .update({ amount: newAmount })
      .eq('profile_id', user.id)
      .eq('currency_id', 2)
      .select('amount')
      .single();
    if (updateError) {
      console.error('Update error:', updateError);
      throw updateError;
    }
    return updated.amount;
  }
}

/**
 * Add a fixed amount of nutrition currency when a shopping item is checked off.
 * Always adds 5 units to currency_id = 2.
 */
export async function addNutritionItemCurrency(
  checked: boolean,
): Promise<number> {
  // fetch authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  let delta = 5;

  if (checked) {
    delta = -delta;
  }
  // try to fetch existing nutrition currency record
  const { data: existing, error: fetchError } = await supabase
    .from('user_currency')
    .select('amount')
    .eq('profile_id', user.id)
    .eq('currency_id', 2)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    throw fetchError;
  }

  if (!existing) {
    // insert new record if none exists
    const { data: inserted, error: insertError } = await supabase
      .from('user_currency')
      .insert({
        profile_id: user.id,
        currency_id: 2,
        amount: delta,
      })
      .select('amount')
      .single();
    if (insertError) {
      console.error('Insert error:', insertError);
      throw insertError;
    }
    return inserted.amount;
  } else {
    // update existing record
    const newAmount = existing.amount + delta;
    const { data: updated, error: updateError } = await supabase
      .from('user_currency')
      .update({ amount: newAmount })
      .eq('profile_id', user.id)
      .eq('currency_id', 2)
      .select('amount')
      .single();
    if (updateError) {
      console.error('Update error:', updateError);
      throw updateError;
    }
    return updated.amount;
  }
}
