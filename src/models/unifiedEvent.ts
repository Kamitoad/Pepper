export type unifiedEvent = {
    source: 'google' | 'task' | 'habit';
    title: string;
    start?: Date;
    end?: Date;
    raw?: any; // optional: original Data
}