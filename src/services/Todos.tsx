import { task } from '../models/task';
import { habit } from '../models/habit';
import { supabase } from '../utils/supabase';
import {scheduleLocalNotification} from "./notifications";

 * Creates a new ToDo of type 'habit' (no notification).
export async function createTask(task: task) {
    const { data, error } = await supabase
        .from('todos')
        .insert(task)
        .select('todoId, title, dueDate')
        .single();
    if (error) throw error;

    // lokale Notification für dueDate planen
    await scheduleLocalNotification(
        data.todoId.toString(),
        data.title,
        new Date(data.dueDate)
    );

    return data;
}

/**
 * Creates a new ToDo of type 'habit' (no notification).
 */
export async function createHabit(habit: task) {
    const { data, error } = await supabase
        .from('todos')
        .insert(habit)
        .select('*')
        .single();
    if (error) throw error;
    return data;
}

/**
 * Liest alle Todos vom Typ 'task' für den aktuellen Nutzer.
 */
export async function readTask() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Nicht authentifiziert');

    const { data, error } = await supabase
        .from('todos')
        .select('*')
        .eq('type', 'task')
        .eq('profileId', user.id);
    if (error) throw error;
    return data;
}

/**
 * Liest alle Todos vom Typ 'habit' für den aktuellen Nutzer.
 */
export async function readHabit() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Nicht authentifiziert');

    const { data, error } = await supabase
        .from('todos')
        .select('*')
        .eq('type', 'habit')
        .eq('profileId', user.id);
    if (error) throw error;
    return data;
}


