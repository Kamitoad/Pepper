// src/services/furniture.ts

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

export async function putItemInventory(furnitureId: string): Promise<{
  id: number;
  profile_id: string;
  furniture_id: string;
  placed: boolean;
}> {
  // Get the currently authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Not authenticated');
  }

  // Insert a new row into "inventory" table
  const { data, error } = await supabase
    .from('inventory')
    .insert({
      profile_id: user.id,
      furniture_id: furnitureId,
      placed: false,
    })
    .select('*')
    .single();

  if (error) {
    // Throw an error if the insert failed
    throw new Error(`Error inserting into inventory: ${error.message}`);
  }

  // Return the newly created inventory record
  return data;
}



/**
 * Fetch inventory counts for a list of furniture IDs for the currently authenticated user.
 *
 * @param furnitureIds - An array of furniture UUIDs to count in the inventory.
 * @returns Promise<Record<string, number>> - A map where each key is a furnitureId and the value is how many times it appears in "inventory".
 * @throws Error if the user is not authenticated or if the Supabase query fails.
 */
export async function getInventoryCounts(
  furnitureIds: string[],
): Promise<Record<string, number>> {
  // Get the authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Not authenticated');
  }

  // Query the "inventory" table for rows matching this user and the given furniture IDs
  const { data, error } = await supabase
    .from('inventory')
    .select('furniture_id')
    .eq('profile_id', user.id)
    .in('furniture_id', furnitureIds);

  if (error) {
    throw new Error(`Error fetching inventory counts: ${error.message}`);
  }

  // Count occurrences of each furniture_id
  const counts: Record<string, number> = {};
  data?.forEach(row => {
    const id = row.furniture_id;
    counts[id] = (counts[id] || 0) + 1;
  });

  return counts;
}
