import { Task } from '../models/Task';
import { supabase } from '../utils/supabase';
import { scheduleLocalNotification } from './notifications';
import { Habit } from '../models/Habit';

function getDurationFactor(durationMinutes: number): number {
  const stepsOfTen = Math.floor(durationMinutes / 10);
  return stepsOfTen * 0.01;
}

function getPriorityFactor(priority): number {
  switch (priority) {
    case 'easy':
      return 1;
      break;
    case 'medium':
      return 1.25;
      break;
    case 'hard':
      return 2;
      break;
    default:
      return 1; // Fallback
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

export async function addTodoCurrency(task: Task): Promise<Task> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  // calculates the needed factors for the currency
  const prioFactor: number = getPriorityFactor(task.priority);
  const durationFactor: number = getDurationFactor(task.duration);
  const dueDateFactor: number = getDueDateFactor(task.dueDate);

  // adds and rounds the factors together
  const factor: number = Number(
    (prioFactor + durationFactor + dueDateFactor).toFixed(2),
  );

  let addCurrencyAmount: number = Math.round(100 * factor);

  // if the task was done and is now not done, the currency gets substracted
  if (task.isDone) {
    addCurrencyAmount = addCurrencyAmount * -1;
  }

  // checks if the user already has a row, for this type of currency
  const { data, error } = await supabase
    .from('user_Currency')
    .select('*')
    .eq('profile_id', user.id)
    .eq('currencyId', 1);

  if (error) throw error;

  let currAmount: number = 0;

  if (data !== undefined && data !== null && data.length > 0) {
    currAmount = data[0].amount;
  }

  if (data === undefined || data.length === 0) {
    // if user does not have the row in the database
    const { data, error } = await supabase.from('user_Currency').insert({
      profile_id: user.id,
      currencyId: 1,
      amount: addCurrencyAmount,
    });

    if (error) {
      console.error('Insert-Fehler:', error);
      return;
    }
  } else {
    // user has the row in the database, amount gets added to currentamount
    const { data, error } = await supabase
      .from('user_Currency')
      .update({
        amount: addCurrencyAmount + currAmount,
      })
      .eq('profile_id', user.id)
      .eq('currencyId', 1);

    if (error) {
      console.error('Insert-Fehler:', error);
      return;
    }
  }

  return data[0];
}

export async function getCurrency(currencyType: number) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('user_Currency')
    .select('*')
    .eq('profile_id', user.id)
    .eq('currencyId', currencyType);

  if (error) throw error;

  return data[0].amount;
}
