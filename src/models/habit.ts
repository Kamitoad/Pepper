import {todoType} from './todoTypes'
import {repeatType} from './todoTypes'
import {priorityType} from './todoTypes'


export interface habit {
    todoId?: number;
    title: string;
    description?: string;
    duration: number;
    type: todoType;
    dueDate: string;
    priority: priorityType;
    isDone: boolean;
    isPlanableByAI: boolean;
    profileId: string;
    repeatType: repeatType;
    interval?: number;
    startDate?: string;
    endDate?: string;
}
