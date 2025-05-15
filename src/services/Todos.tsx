import {Task} from '../models/Task';
import {supabase} from '../utils/supabase';
import {scheduleLocalNotification} from "./notifications";
import {Habit} from "../models/Habit";

export async function createTask(task: Task) {
    const {data, error} = await supabase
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
    const {data, error} = await supabase
        .from('todos')
        .insert(habit)
        .select('*')
        .single();
    if (error) throw error;
    return data;
}

export async function readTask(prioSort?: boolean, prioASC?: boolean, dueDateSort?: boolean, dueDateASC?: boolean) {
    const {data: {user}, error: userError} = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Nicht authentifiziert');

    // Basis-Query
    let query = supabase
        .from('todos')
        .select('*')
        .eq('type', 'task')
        .eq('profileId', user.id);

    // Prioritäts-Sortierung
    if (prioSort) {
        query = query.order('priority', {ascending: prioASC});
    } else if (dueDateSort) {
        query = query.order('dueDate', {ascending: dueDateASC});
    }

    const {data, error} = await query;
    if (error) throw error;
    return data || [];
}

/**
 * Liest alle Todos vom Typ 'habit' für den aktuellen Nutzer.
 */
export async function readHabit(prioSort?: boolean, prioASC?: boolean, dueDateSort?: boolean, dueDateASC?: boolean) {
    const {data: {user}, error: userError} = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Nicht authentifiziert');

    // Basis-Query
    let query = supabase
        .from('todos')
        .select('*')
        .eq('type', 'habit')
        .eq('profileId', user.id);

    // Prioritäts-Sortierung
    if (prioSort) {
        query = query.order('priority', {ascending: prioASC});
    } else if (dueDateSort) {
        query = query.order('dueDate', {ascending: dueDateASC});
    }

    const {data, error} = await query;
    if (error) throw error;
    return data || [];
}




// gets the furthest away due date from a users todos
export async function getFurthestDueDate(): Promise<Date | null> {
    const {data: {user}, error: userError} = await supabase.auth.getUser()

    if (userError || !user) {
        throw new Error('Nicht authentifiziert')
    }

    const {data, error} = await supabase
        .from('todos')
        .select('dueDate')
        .eq('type', 'task')
        .eq('profileId', user.id)
        .order('dueDate', {ascending: false})
        .limit(1)
        .single()

    if (error) throw error

    return data?.dueDate ? new Date(data.dueDate) : null
}

export async function readKINotDoneTask() {
    const {data: {user}, error: userError} = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const {data, error} = await supabase
        .from('todos')
        .select('*').eq("type", "task").eq("isPlanableByAI", true).eq("isDone", false);

    if (error) throw error;
    return data;
}

export async function readKINotDoneHabit() {
    const {data: {user}, error: userError} = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const {data, error} = await supabase
        .from('todos')
        .select('*').eq("type", "habit").eq("isPlanableByAI", true).eq("isDone", false);

    if (error) throw error;
    return data;
}

export async function updateTask(
    todoId: number,
    updates: Partial<Task>
): Promise<Task> {
    const {data, error} = await supabase
        .from('todos')
        .update(updates)
        .eq('todoId', todoId)
        .select()
        .single()

    if (error) {
        console.error('Fehler beim Aktualisieren des Tasks:', error)
        throw error
    }

    return data!
}

export async function updateHabit(
    todoId: number,
    updates: Partial<Habit>
): Promise<Habit> {
    const {data, error} = await supabase
        .from('todos')
        .update(updates)
        .eq('todoId', todoId)
        .select()
        .single()

    if (error) {
        console.error('Fehler beim Aktualisieren des Tasks:', error)
        throw error
    }

    return data!
}

export async function doneTodo(
    todoId: number,
    isDone: boolean
) {
    const {data, error} = await supabase
        .from('todos')
        .update({"isDone": isDone})
        .eq('todoId', todoId)

    if (error) {
        console.error('Fehler beim Aktualisieren des Tasks:', error)
        throw error
    }

    return data!
}

export async function getSingleTodo(todoId: string): Promise<Task> {
    const {data: {user}, error: userError} = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const {data, error} = await supabase
        .from('todos')
        .select('*').eq("todoId", todoId);

    if (error) throw error;
    return data[0];
}
