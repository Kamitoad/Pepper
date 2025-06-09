// src/hooks/useFurnitureOps.ts
import { useState, useCallback } from 'react';
import {
  insertFurnitureOps,
  deleteFurnitureOps,
  PlaceOp,
  RemoveOp, deleteInventoryItems,
} from '../services/game/furnitureService';
import { PlacedItem } from '../../app/(app)/game/[towerId]';
export type FurnitureOp =
    | ({ type: 'place' } & PlaceOp & { inventoryId: string })
    | ({ type: 'remove' } & RemoveOp)
    | ({ type: 'inv_remove'; inventoryId: string });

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

  const enqueueInventoryRemove = useCallback((inventoryId: string) => {
    console.log('[useFurnitureOps] enqueueInventoryRemove', inventoryId);
    setPendingOps(prev => [...prev, { type: 'inv_remove', inventoryId }]);
  }, []);


  const enqueuePlace = useCallback((op: PlaceOp) => {
    console.log('[useFurnitureOps] enqueuePlace', op);
    setPendingOps(prev => [...prev, { type: 'place', ...op }]);
  }, []);

  const enqueueRemove = useCallback((recordId: string) => {
    console.log('[useFurnitureOps] enqueueRemove', recordId);
    setPendingOps(prev => [...prev, { type: 'remove', recordId }]);
  }, []);

  const syncPending = useCallback(async () => {
    console.log('[useFurnitureOps] syncPending, pendingOps=', pendingOps);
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
      const invRemoves = pendingOps.filter(o => o.type === 'inv_remove') as { inventoryId: string }[];
      console.warn('[useFurnitureOps] invRemoves=', invRemoves);
      console.log(invRemoves.length)
      if (invRemoves.length) {
        const ids = invRemoves.map(o => o.inventoryId);
        console.log('[useFurnitureOps] calling deleteInventoryItems with', ids);
        await deleteInventoryItems(userId, ids);
        console.log('[useFurnitureOps] deleteInventoryItems done');
      }
      setPendingOps([]);
    } catch (err: any) {
      console.error('[useFurnitureOps] syncPending ERROR', err);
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
    enqueueInventoryRemove,
    enqueuePlace,
    enqueueRemove,
    syncPending,
    syncing,
    syncError,
  };
}
