
export type Tower = {
    id: string;
    name: string;
    type: 'todoTower' | 'nutritionTower' | 'mentalHealthTower';
    pos_x: number;
    pos_y: number;
    created_at: string;
};
