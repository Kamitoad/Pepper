import {todoType} from './todoTypes'
import {repeatType} from './todoTypes'
import {priorityType} from './todoTypes'


export interface task {
    toDoId?: number;
    title: string;
    dueDate?: string;
    description?: string;
    type: todoType;
    priority: priorityType;
    isDone: boolean;
    isPlanableByAI: boolean;
    profileId: string;
    repeatType: repeatType;
    interval?: number;
    startDate?: string;
    endDate?: string;
}
