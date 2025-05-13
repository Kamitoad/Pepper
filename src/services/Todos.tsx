import { task } from '../models/task';
import { supabase } from '../utils/supabase';
import {scheduleLocalNotification} from "./notifications";
import {Habit} from "../models/Habit";

export async function createTask(task: task) {
    const { data, error } = await supabase
        .from('todos')
        .insert(task)
        .select('todoId, title, dueDate')
        .single();
    if (error) throw error;

    await scheduleLocalNotification(
        data.todoId.toString(),
        data.title,
        new Date(data.dueDate)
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


