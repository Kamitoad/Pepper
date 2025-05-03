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



export async function readTask() {
    console.log("task")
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

export async function readHabit() {
    console.log("habit")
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


