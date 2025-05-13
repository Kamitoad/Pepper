export type unifiedEvent = {
    source: 'google' | 'task' | 'habit';
    title: string;
    start?: Date;
    end?: Date;
    todoId?: number,
    raw?: any; // optional: original Data
}