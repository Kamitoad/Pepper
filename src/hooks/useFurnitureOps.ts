// src/hooks/useFurnitureOps.ts

import { useState, useCallback } from 'react';
import {
    insertFurnitureOps,
    deleteFurnitureOps,
    updateFurniturePositions,
    insertInventoryItems,
    deleteInventoryItems,
} from '../services/game/furnitureService';
import {InventoryItemType} from "../models/BuildMenu";
import {PlacedItem} from "../models/DragAndDrop";

/**
 * Custom hook that manages furniture placement, movement,
 * and removal operations for a user’s tower.
 *
 * @param userId  – the current user’s ID (profile_id in DB)
 * @returns an object with:
 *   - placedItems: array of items currently placed in the tower
 *   - setPlacedItems: setter for placedItems (for initialization)
 *   - loading: boolean flag while any operation is in progress
 *   - error: string|null for any operation error
 *   - placeFromInventory: fn to move an item from inventory into the tower
 *   - moveExisting: fn to move an already placed item within the tower
 *   - removeToInventory: fn to remove a placed item back into inventory
 */
export function useFurnitureOps(userId?: string) {
    // State: items currently placed in the tower grid
    const [placedItems, setPlacedItems] = useState<PlacedItem[]>([]);
    // State: global loading flag for async operations
    const [loading, setLoading] = useState(false);
    // State: capture any error messages from operations
    const [error, setError] = useState<string | null>(null);

    /**
     * placeFromInventory
     *
     * 1) Deletes the inventory record for the given item ID.
     * 2) Inserts a new user_furniture record (returns new UUID).
     * 3) Adds the new PlacedItem to local state.
     *
     * @param inv     – the inventory item to place
     * @param floorId – the target floor ID in which to place
     * @param pos_x   – x-coordinate in grid units
     * @param pos_y   – y-coordinate in grid units
     */
    const placeFromInventory = useCallback(
        async (inv: InventoryItemType, floorId: string, pos_x: number, pos_y: number) => {
            if (!userId) return;         // guard if user not defined
            setLoading(true);
            setError(null);

            try {
                // Step 1: remove from inventory table
                await deleteInventoryItems(userId, [inv.id]);

                // Step 2: insert into user_furniture, get back new row(s)
                const rows = await insertFurnitureOps(userId, [
                    { templateId: inv.furniture_id, floorId, pos_x, pos_y },
                ]);
                const newId = rows[0].id;   // the generated UUID for the placed item

                // Step 3: update local placedItems state
                const newPlaced: PlacedItem = {
                    id: newId,
                    floorId,
                    furniture_id: inv.furniture_id,
                    pos_x,
                    pos_y,
                    furniture_templates: inv.furniture_templates,
                };
                setPlacedItems(ps => [...ps, newPlaced]);
            } catch (e: any) {
                // record error and rethrow for caller
                setError(e.message);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [userId],
    );

    /**
     * moveExisting
     *
     * Updates the position of an already-placed item both in the DB
     * and in local state.
     *
     * @param pi      – the placed item to move
     * @param floorId – new target floor ID
     * @param pos_x   – new x-coordinate
     * @param pos_y   – new y-coordinate
     */
    const moveExisting = useCallback(
        async (pi: PlacedItem, floorId: string, pos_x: number, pos_y: number) => {
            setLoading(true);
            setError(null);

            try {
                // Update the DB record
                await updateFurniturePositions([{ recordId: pi.id, floorId, pos_x, pos_y }]);

                // Reflect the change in local React state
                setPlacedItems(ps =>
                    ps.map(item =>
                        item.id === pi.id
                            ? { ...item, floorId, pos_x, pos_y }
                            : item
                    )
                );
            } catch (e: any) {
                setError(e.message);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [],  // no external dependencies besides DB service
    );

    /**
     * removeToInventory
     *
     * 1) Deletes the placed furniture record in user_furniture.
     * 2) Inserts a new inventory record (returns numeric ID).
     * 3) Removes the item from local placedItems state.
     * 4) Returns the new InventoryItemType for caller to add back to inventory list.
     *
     * @param pi – the placed item to remove
     * @returns a Promise resolving to the new inventory record
     */
    const removeToInventory = useCallback(
        async (pi: PlacedItem): Promise<{
            id: number;
            furniture_id: string;
            furniture_templates: any;
        }> => {
            if (!userId) {
                return Promise.reject(new Error('User not defined'));
            }
            setLoading(true);
            setError(null);

            try {
                // Step 1: delete from user_furniture
                await deleteFurnitureOps([pi.id]);

                // Step 2: insert back into inventory table
                const rows = await insertInventoryItems(userId, [pi.furniture_id]);
                const newInvId = rows[0].id; // numeric ID (bigint)

                // Step 3: update local placedItems state
                setPlacedItems(ps => ps.filter(item => item.id !== pi.id));

                // Return the new inventory item data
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

    // Return all state and action handlers to the component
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
