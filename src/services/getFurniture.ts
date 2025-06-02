// src/services/getFurniture.ts

import { supabase } from '../utils/supabase'; // Import the shared Supabase client
import { FurnitureTemplate } from '../models/Furniture'; // Import the TS interface

/**
 * English comment:
 * Fetch all rows from "furniture_templates" where type === "nutritionFloor".
 *
 * @returns Promise<FurnitureTemplate[]> - an array of matching furniture templates
 * @throws Error if the Supabase query fails
 */
export async function getFurnitureBuyMenu(
  type: string,
): Promise<FurnitureTemplate[]> {
  console.log(type);
  let floorType: string;

  switch (type) {
    case 'todoTower':
      floorType = 'todoFloor';
      break;
    case 'nutritionTower':
      floorType = 'nutritionFloor';
      break;
    case 'mentalHealthTower':
      floorType = 'mentalHealthFloor';
      break;

    default: // task
      floorType = 'todoFloor';

  }

  // Query the "furniture_templates" table and filter by type = "nutritionFloor"
  const { data, error } = await supabase
    .from('furniture_templates')
    .select('*')
    .eq('type', floorType);

  if (error) {
    // Throw an error if the query failed
    throw new Error(
      `Error fetching nutritionFloor templates: ${error.message}`,
    );
  }

  // Return the array of fetched rows (or an empty array if none)
  return data ?? [];
}
