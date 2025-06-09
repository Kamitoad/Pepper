// src/hooks/useFurnitureOps.ts
import { useState, useCallback } from 'react';
import {
  insertFurnitureOps,
  deleteFurnitureOps,
  PlaceOp,
  RemoveOp,
} from '../services/game/furnitureService';
import { PlacedItem } from '../../app/(app)/game/[towerId]';
export type FurnitureOp =
  | ({ type: 'place' } & PlaceOp)
  | ({ type: 'remove' } & RemoveOp);

export function useFurnitureOps(userId?: string) {
  const [pendingOps, setPendingOps] = useState<FurnitureOp[]>([]);
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const addPlaced = useCallback((pi: PlacedItem) => {
    setPlacedItems(prev => [...prev, pi]);
  }, []);

  const removePlaced = useCallback((id: string) => {
    setPlacedItems(prev => prev.filter(pi => pi.id !== id));
  }, []);

  const enqueuePlace = useCallback((op: PlaceOp) => {
    setPendingOps(prev => [...prev, { type: 'place', ...op }]);
  }, []);

  const enqueueRemove = useCallback((recordId: string) => {
    setPendingOps(prev => [...prev, { type: 'remove', recordId }]);
  }, []);

  const syncPending = useCallback(async () => {
    if (!userId || !pendingOps.length) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const placeOps = pendingOps.filter(
        o => o.type === 'place',
      ) as (PlaceOp & { type: 'place' })[];
      if (placeOps.length) {
        const inserted = await insertFurnitureOps(userId, placeOps);
        inserted.forEach(row => {
          setPlacedItems(prev =>
            prev.map(pi =>
              // @ts-ignore
              pi.tempId === row.client_temp_id ? { ...pi, id: row.uuid } : pi,
            ),
          );
        });
      }
      const removeOps = pendingOps.filter(
        o => o.type === 'remove',
      ) as RemoveOp[];
      if (removeOps.length) {
        await deleteFurnitureOps(removeOps);
      }
      setPendingOps([]);
    } catch (err: any) {
      setSyncError(err.message);
    } finally {
      setSyncing(false);
    }
  }, [pendingOps, userId]);

  return {
    placedItems,
    removePlaced,
    addPlaced,
    pendingOps,
    enqueuePlace,
    enqueueRemove,
    syncPending,
    syncing,
    syncError,
  };
}
