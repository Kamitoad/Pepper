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
    .from('todo_statistic')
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
    .from('todo_statistic')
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
