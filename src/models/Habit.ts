import {todoType, repeatType, priorityType} from './todoTypes'

export interface Habit {
    todoId?: number;
    title: string;
    description?: string;
    type: todoType;
    dueDate: string;
    priority: priorityType;
    isDone: boolean;
    isPlanableByAI: boolean;
    profileId: string;
    repeatType: repeatType;
    duration: number,
    interval?: number;
    startDate?: string;
    endDate?: string;
}
