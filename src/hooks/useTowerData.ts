// src/hooks/useTowerData.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { Tower, FloorWithFurniture } from '../models/Tower';

export function useTowerData(towerId?: string, userId?: string) {
  const [tower, setTower] = useState<Tower | null>(null);
  const [floors, setFloors] = useState<FloorWithFurniture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // zentrale Fetch-Funktion, kann auch als refetch verwendet werden
  const fetchData = useCallback(async () => {
    if (!towerId || !userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // 1) Tower
      const { data: towerData, error: towerErr } = await supabase
          .from('towers')
          .select('*')
          .eq('id', towerId)
          .single();
      if (towerErr) throw towerErr;
      setTower(towerData);

      // 2) Floors inkl. aller user_furniture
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
          .order('level', { ascending: true });
      if (floorsErr) throw floorsErr;

      // 3) Nur die Möbel des aktuellen Nutzers
      const enriched = (floorsData || []).map(fl => ({
        ...fl,
        user_furniture: fl.user_furniture.filter(u => u.profile_id === userId),
      }));
      setFloors(enriched);
    } catch (err) {
      console.error('Fetch-Fehler in useTowerData:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [towerId, userId]);

  // initial & auf dependency-Änderung
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    tower,
    floors,
    loading,
    error,
    /** erneutes Laden der Daten */
    refetch: fetchData,
  };
}
