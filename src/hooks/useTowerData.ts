// src/hooks/useTowerData.ts

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { Tower, FloorWithFurniture } from '../models/Tower';

/**
 * Custom hook to fetch and manage tower and floor data for a given user.
 *
 * @param towerId  – ID of the tower to load
 * @param userId   – ID of the current user (used to filter user-specific furniture)
 * @returns {
 *   tower: Tower | null,                   // the main tower record or null while loading
 *   floors: FloorWithFurniture[],          // array of floors with nested furniture for this user
 *   loading: boolean,                      // true while the fetch is in progress
 *   error: Error | null,                   // error object if the fetch failed
 *   refetch: () => Promise<void>           // function to reload tower & floor data
 * }
 */
export function useTowerData(towerId?: string, userId?: string) {
  // State to hold the tower record
  const [tower, setTower] = useState<Tower | null>(null);
  // State to hold floors and their associated furniture
  const [floors, setFloors] = useState<FloorWithFurniture[]>([]);
  // Loading flag for initial fetch or refetch
  const [loading, setLoading] = useState(true);
  // Error state to capture any exceptions
  const [error, setError] = useState<Error | null>(null);

  /**
   * fetchData
   *
   * Performs two sequential Supabase queries:
   *  1) Loads the main Tower by ID
   *  2) Loads all Floors for that tower, including all user_furniture
   *     then filters out furniture not owned by the current user
   *
   * Sets loading and error states appropriately.
   */
  const fetchData = useCallback(async () => {
    // If missing essential parameters, skip fetching and clear loading
    if (!towerId || !userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1) Fetch the Tower record
      const { data: towerData, error: towerErr } = await supabase
          .from('towers')
          .select('*')
          .eq('id', towerId)
          .single();
      if (towerErr) throw towerErr;
      setTower(towerData);

      // 2) Fetch Floors and their nested user_furniture records
      const { data: floorsData, error: floorsErr } = await supabase
          .from('floors')
          .select(`
          *,
          user_furniture (
            id,
            floorid,
            templateid,
            profile_id,
            pos_x,
            pos_y,
            purchased,
            furniture_templates (
              id,
              name,
              width,
              height,
              asseturl
            )
          )
        `)
          .eq('towerid', towerId)
          .eq('profile_id', userId)
          .order('level', { ascending: true });
      if (floorsErr) throw floorsErr;

      // 3) Filter out any furniture entries not owned by this user
      const enriched = (floorsData || []).map(fl => ({
        ...fl,
        user_furniture: fl.user_furniture.filter(u => u.profile_id === userId),
      }));
      setFloors(enriched);

    } catch (err) {
      // Log and capture any errors
      console.error('Error fetching tower data in useTowerData:', err);
      setError(err as Error);
    } finally {
      // Always clear loading flag
      setLoading(false);
    }
  }, [towerId, userId]);  // Recreate fetchData if towerId or userId change

  // Trigger initial fetch and any time fetchData callback changes
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Expose state and refetch function to consuming components
  return {
    tower,
    floors,
    loading,
    error,
    refetch: fetchData,
  };
}
