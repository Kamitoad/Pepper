import {todoType, repeatType, priorityType} from './todoTypes'

export interface Task {
    todoId?: number;
    title: string;
    dueDate?: string;
    description?: string;
    type: todoType;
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
