// src/hooks/useFloorOps.ts
import { useState, useCallback } from 'react';
import { Floor } from '../models/Tower';
import { buyFloor } from '../services/game/floorService';

export function useFloorOps(
  userId?: string,
  towerId?: string,
  towerType?: Floor['type'],
  refetch?: () => Promise<void>,     // aus useTowerData
) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const addFloor = useCallback(
    async (nextLevel: number) => {
      if (!userId || !towerId || !towerType) return;
      setLoading(true); setError(null);
      try {
        const newFloor = await buyFloor(userId, towerId, towerType, nextLevel);
        await refetch?.();           // Tower- & Floors-Liste neu laden
        return newFloor;
      } catch (e: any) {
        setError(e.message ?? 'Unbekannter Fehler');
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [userId, towerId, towerType, refetch],
  );

  return { addFloor, loading, error };
}
