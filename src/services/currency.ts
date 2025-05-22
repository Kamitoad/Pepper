import {Task} from '../models/Task';
import {supabase} from '../utils/supabase';
import {scheduleLocalNotification} from './notifications';
import {Habit} from '../models/Habit';

function getDurationFactor(durationMinutes: number): number {
    const stepsOfTen = Math.floor(durationMinutes / 10)
    return stepsOfTen * 0.01
}

function getPriorityFactor(priority): number {

    console.log("priority" + priority);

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
            return 0;  // Fallback
    }


}

function getDueDateFactor(dueDateString: string): number {
    const dueDate = new Date(dueDateString)
    if (isNaN(dueDate.getTime())) {
        console.warn(`Invalid dueDate: "${dueDateString}"`)
        return 0
    }

    // Datum ohne Uhrzeit
    const today = new Date()
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())

    return todayDate <= dueDateOnly ? 0.05 : 0
}


export async function addTodoCurrency(task: Task): Promise<Task> {
    const {
        data: {user},
        error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert');
    }

    const prioFactor: number = getPriorityFactor(task.priority);
    const durationFactor: number = getDurationFactor(task.duration);
    const dueDateFactor: number = getDueDateFactor(task.dueDate);


    const factor: number = prioFactor + durationFactor + dueDateFactor;

    const addCurrencyAmount: number = 100 * factor;

    console.log("factor" + factor);
    console.log("currencyAmount" + addCurrencyAmount);

    const {data, error} = await supabase
        .from('userCurrency')
        .select('*')
        .eq('profileId', user.id).eq("currencyId", 1);


    if (error) throw error;

    const currAmount :number = data[0].amount;

    if (data == undefined) {
        const {data, error} = await supabase
            .from('userCurrency')
            .insert({
                profileId: user.id,
                currencyId: 1,
                amount: addCurrencyAmount,
            })

        if (error) {
            console.error('Insert-Fehler:', error)
            return
        }
    } else {

        console.log(currAmount);

        const {data, error} = await supabase
            .from('userCurrency')
            .update({
                amount: addCurrencyAmount + currAmount,
            })
            .eq('profileId', user.id)
            .eq('currencyId', 1)



        if (error) {
            console.error('Insert-Fehler:', error)
            return
        }
    }

    return data[0];
}
