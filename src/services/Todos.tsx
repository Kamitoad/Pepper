import { Task } from '../models/Task';
import { supabase } from '../utils/supabase';
import { scheduleLocalNotification } from './notifications';
import { Habit } from '../models/Habit';

export async function createTask(task: Task) {
  const { data, error } = await supabase
    .from('todos')
    .insert(task)
    .select('todoId, title, dueDate')
    .single();
  if (error) throw error;

  await scheduleLocalNotification(
    data.todoId.toString(),
    data.title,
    new Date(data.dueDate),
  );

  return data;
}

export async function createHabit(habit: Habit) {
  const { data, error } = await supabase
    .from('todos')
    .insert(habit)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function readTask() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Nicht authentifiziert');

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'task')
    .eq('profile_id', user.id);
  if (error) throw error;
  return data || [];
}

export async function readNotDoneTask() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Nicht authentifiziert');

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'task')
    .eq('isDone', false)
    .eq('profile_id', user.id);
  if (error) throw error;
  return data || [];
}

export async function readNotDoneHabit() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Nicht authentifiziert');

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'habit')
    .eq('isDone', false)
    .eq('profile_id', user.id);
  if (error) throw error;
  return data || [];
}

/**
 * Liest alle Todos vom Typ 'habit' für den aktuellen Nutzer.
 */
export async function readHabit() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Nicht authentifiziert');

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'habit')
    .eq('profile_id', user.id);
  if (error) throw error;
  return data || [];
}

// gets the furthest away due date from a users todos
export async function getFurthestDueDate(): Promise<Date | null> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('todos')
    .select('dueDate')
    .eq('type', 'task')
    .eq('profile_id', user.id)
    .order('dueDate', { ascending: false })
    .limit(1)
    .single();

  if (error) throw error;

  return data?.dueDate ? new Date(data.dueDate) : null;
}

export async function readKINotDoneTask() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'task')
    .eq('isPlanableByAI', true)
    .eq('isDone', false);

  if (error) throw error;
  return data;
}

export async function readKINotDoneHabit() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('type', 'habit')
    .eq('isPlanableByAI', true)
    .eq('isDone', false);

  if (error) throw error;
  return data;
}

export async function updateTask(
  todoId: number,
  updates: Partial<Task>,
): Promise<Task> {
  const { data, error } = await supabase
    .from('todos')
    .update(updates)
    .eq('todoId', todoId)
    .select()
    .single();

  if (error) {
    console.error('Fehler beim Aktualisieren des Tasks:', error);
    throw error;
  }

  return data!;
}

export async function updateHabit(
  todoId: number,
  updates: Partial<Habit>,
): Promise<Habit> {
  const { data, error } = await supabase
    .from('todos')
    .update(updates)
    .eq('todoId', todoId)
    .select()
    .single();

  if (error) {
    console.error('Fehler beim Aktualisieren des Tasks:', error);
    throw error;
  }

  return data!;
}

export async function doneTodo(todoId: number, isDone: boolean) {
  const { data, error } = await supabase
    .from('todos')
    .update({ isDone: isDone })
    .eq('todoId', todoId);

  if (error) {
    console.error('Fehler beim Aktualisieren des Tasks:', error);
    throw error;
  }

  return data!;
}

export async function getSingleTodo(todoId: string): Promise<Task> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Nicht authentifiziert');
  }

  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('todoId', todoId);

  if (error) throw error;
  return data[0];
}

export async function deleteTodo(todoId: string): Promise<void> {
  const { error } = await supabase.from('todos').delete().eq('todoId', todoId);

  if (error) {
    console.error('Fehler beim Löschen des Tasks:', error);
    throw error;
  }
}

export async function deleteTodos(todoIds: number[]): Promise<void> {
  const { error } = await supabase.from('todos').delete().in('todoId', todoIds);

  if (error) {
    console.error('Fehler beim Löschen der Tasks:', error);
    throw error;
  }
}
