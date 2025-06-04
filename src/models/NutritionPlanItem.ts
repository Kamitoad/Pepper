// src/models/NutritionPlanItem.ts

export type DishCategory =
    | 'Salad'
    | 'Pasta'
    | 'Pizza'
    | 'Burger'
    | 'Sandwich'
    | 'Soup'
    | 'Wrap'
    | 'Taco'
    | 'Seafood'
    | 'Dessert'
    | 'Other';

export interface NutritionPerServing {
    calories: number;
    protein_g: number;
    fat_g: number;
    sugar_g: number;
}

export interface NutritionPlanItem {
    day: string;
    title: string;
    description: string;
    ingredients: Array<{ name: string; quantity: string }>;
    steps: string[];
    cooking_time_minutes: number;
    servings: number;
    category: DishCategory;
    nutrition_per_serving: NutritionPerServing;
}
