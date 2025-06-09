// src/hooks/useFurnitureOps.ts
import { useState, useCallback } from 'react';
import {
    insertFurnitureOps,
    deleteFurnitureOps,
    updateFurniturePositions,
    insertInventoryItems,
    deleteInventoryItems,
} from '../services/game/furnitureService';
import { InventoryItemType } from '../components/game/BuildMenu';
import { PlacedItem } from './useDragAndDrop';

export function useFurnitureOps(userId?: string) {
    const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
    const [loading, setLoading]         = useState(false);
    const [error, setError]             = useState<string | null>(null);

    /** Neu aus Inventar → Tower */
    const placeFromInventory = useCallback(
        async (inv: InventoryItemType, floorId: string, pos_x: number, pos_y: number) => {
            if (!userId) return;
            setLoading(true);
            setError(null);
            try {
                // 1) aus Inventar löschen
                await deleteInventoryItems(userId, [inv.id]);
                // 2) in user_furniture einfügen
                const rows = await insertFurnitureOps(userId, [
                    { templateId: inv.furniture_id, floorId, pos_x, pos_y },
                ]);
                const newId = rows[0].id; // UUID
                // 3) State updaten
                const newPlaced: PlacedItem = {
                    id:                newId,
                    floorId,
                    furniture_id:      inv.furniture_id,
                    pos_x,
                    pos_y,
                    furniture_templates: inv.furniture_templates,
                };
                setPlacedItems(ps => [...ps, newPlaced]);
            } catch (e: any) {
                setError(e.message);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [userId],
    );

    /** Vorhandenes Möbel verschieben */
    const moveExisting = useCallback(
        async (pi: PlacedItem, floorId: string, pos_x: number, pos_y: number) => {
            setLoading(true);
            setError(null);
            try {
                await updateFurniturePositions([{ recordId: pi.id, floorId, pos_x, pos_y }]);
                setPlacedItems(ps =>
                    ps.map(item =>
                        item.id === pi.id ? { ...item, floorId, pos_x, pos_y } : item
                    )
                );
            } catch (e: any) {
                setError(e.message);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [],
    );

    /** Möbel zurück ins Inventar */
    const removeToInventory = useCallback(
        async (pi: PlacedItem): Promise<{ id: number; furniture_id: string; furniture_templates: any }> => {
            if (!userId) return Promise.reject();
            setLoading(true);
            setError(null);
            try {
                // 1) aus user_furniture löschen
                await deleteFurnitureOps([pi.id]);
                // 2) als Inventory-Eintrag anlegen
                const rows = await insertInventoryItems(userId, [pi.furniture_id]);
                const newInvId = rows[0].id; // bigint
                // 3) State updaten
                setPlacedItems(ps => ps.filter(item => item.id !== pi.id));
                return {
                    id: newInvId,
                    furniture_id: pi.furniture_id,
                    furniture_templates: pi.furniture_templates,
                };
            } catch (e: any) {
                setError(e.message);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [userId],
    );

    return {
        placedItems,
        setPlacedItems,
        loading,
        error,
        placeFromInventory,
        moveExisting,
        removeToInventory,
    };
}
