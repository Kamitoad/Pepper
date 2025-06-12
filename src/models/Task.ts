import { todoType, repeatType, priorityType } from './todoTypes';

export interface Task {
  todo_id?: number;
  title: string;
  dueDate?: string;
  description?: string;
  type: todoType;
  priority: priorityType;
  isDone: boolean;
  isPlanableByAI: boolean;
  profile_id: string;
  repeatType: repeatType;
  duration: number;
  interval?: number;
  startDate?: string;
  endDate?: string;
}
