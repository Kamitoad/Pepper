import { task } from '../models/task';
import { habit } from '../models/habit';
import { supabase } from '../utils/supabase';

export async function createTask(task:task) {
    const {data, error} = await supabase
        .from('todos')
        .insert([task]);

    if (error) throw error;
    return data;
}
export async function createHabit(habit: habit) {
    const { data, error } = await supabase
        .from('todos')
        .insert([habit]);

    if (error) throw error;
    return data;
}

// gets the furthest away due date from a users todos
export async function getFurthestDueDate(): Promise<Date | null> {
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
        throw new Error('Nicht authentifiziert')
    }

    const { data, error } = await supabase
        .from('todos')
        .select('dueDate')
        .eq('type', 'task')
        .eq('profileId', user.id)
        .order('dueDate', { ascending: false })
        .limit(1)
        .single()

    if (error) throw error

    return data?.dueDate ? new Date(data.dueDate) : null
}



export async function readTask() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const { data, error } = await supabase
        .from('todos')
        .select('*').eq("type", "task");

    if (error) throw error;
    return data;
}

export async function readKINotDoneTask() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const { data, error } = await supabase
        .from('todos')
        .select('*').eq("type", "task").eq("isPlanableByAI", true).eq("isDone", false);

    if (error) throw error;
    return data;
}



export async function readHabit() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const { data, error } = await supabase
        .from('todos')
        .select('*').eq("type", "habit");

    if (error) throw error;
    return data;
}
export async function readKINotDoneHabit() {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const { data, error } = await supabase
        .from('todos')
        .select('*').eq("type", "habit").eq("isPlanableByAI", true).eq("isDone", false);

    if (error) throw error;
    return data;
}


