import { Task } from '../models/Task';
import { supabase } from '../utils/supabase';
import { scheduleLocalNotification } from './notifications';
import { Habit } from '../models/Habit';

export async function addTaskStatistic(
  priority: number,
  isDone: boolean,
): Promise<void> {
  // 0 is priority easy, 1: medium, 2:hard, 3: habits

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const statisticColumns = [
    'tasks_easy',
    'tasks_medium',
    'tasks_hard',
    'habits',
  ] as const;

  const col = statisticColumns[priority] ?? statisticColumns[0];

  const current = await getAllStatistic();
  const oldValue = current[priority] ?? 0;
  let newValue;
  if (isDone) {
    newValue = oldValue - 1;
  } else {
    newValue = oldValue + 1;
  }

  const updateObj = { [col]: newValue };

  const { error } = await supabase
    .from('statistic_todo')
    .update(updateObj)
    .eq('profile_id', user.id);

  if (error) {
    console.error('Update fehlgeschlagen:', error);
    throw error;
  }
}

export async function getAllStatistic(): Promise<number[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }
  const { data, error } = await supabase
    .from('statistic_todo')
    .select('tasks_easy, tasks_medium, tasks_hard, habits')
    .eq('profile_id', user.id)
    .single();

  if (error) {
    throw error;
  }
  if (!data) {
    return [0, 0, 0, 0];
  }

  return [data.tasks_easy, data.tasks_medium, data.tasks_hard, data.habits];
}

export async function addNutritionItemStatistic(
  checked: boolean,
): Promise<void> {
  // Retrieve authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  // Fetch current items_bought count
  const { data, error: fetchError } = await supabase
    .from('statistic_nutrition')
    .select('items_bought')
    .eq('profile_id', user.id)
    .single();

  if (fetchError) {
    throw fetchError;
  }

  const oldValue = data?.items_bought ?? 0;
  let newValue;

  if (checked) {
    newValue = oldValue - 1;
  } else {
    newValue = oldValue + 1;
  }

  // Update the items_bought count
  const { error } = await supabase
    .from('statistic_nutrition')
    .update({ items_bought: newValue })
    .eq('profile_id', user.id);

  if (error) {
    console.error('Update failed:', error);
    throw error;
  }
}

export async function addNutritionCookingStatistic(
  timeCooked: number,
): Promise<void> {
  // Retrieve authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  // Fetch current items_bought count
  const { data, error: fetchError } = await supabase
    .from('statistic_nutrition')
    .select('meals_cooked, time_cooked')
    .eq('profile_id', user.id)
    .single();

  if (fetchError) {
    throw fetchError;
  }

  const oldValueMealsCooked = data?.meals_cooked ?? 0;
  const oldValueTimeCooked = data?.time_cooked ?? 0;

  let newValueMealsCooked = oldValueMealsCooked + 1;
  let newValueTimeCooked = oldValueTimeCooked + timeCooked;

  // Update the items_bought count
  const { error } = await supabase
    .from('statistic_nutrition')
    .update({
      meals_cooked: newValueMealsCooked,
      time_cooked: newValueTimeCooked,
    })
    .eq('profile_id', user.id);

  if (error) {
    console.error('Update failed:', error);
    throw error;
  }
}
