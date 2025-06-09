// src/hooks/useFloorOps.ts

import { useState, useCallback } from 'react';
import { Floor } from '../models/Tower';
import { buyFloor } from '../services/game/floorService';

/**
 * Custom hook for managing the “buy new floor” operation.
 *
 * @param userId     – ID of the current user (profile_id in DB)
 * @param towerId    – ID of the tower to which the new floor will be added
 * @param towerType  – Type of the tower, e.g. 'todoTower' | 'mentalHealthTower' | 'nutritionTower'
 * @param refetch    – Optional callback to reload tower & floor data after purchase
 *
 * @returns
 *   addFloor     – async function to purchase & add a new floor
 *   loading      – boolean flag, true while purchase is in progress
 *   error        – string message if purchase fails, else null
 */
export function useFloorOps(
    userId?: string,
    towerId?: string,
    towerType?: Floor['type'],
    refetch?: () => Promise<void>,
) {
    // Local loading state while the buyFloor request is underway
    const [loading, setLoading] = useState(false);
    // Local error state to capture any errors from buyFloor
    const [error, setError] = useState<string | null>(null);

    /**
     * addFloor
     *
     * Initiates the purchase of a new floor:
     * 1) Validates that userId, towerId, and towerType are defined.
     * 2) Calls buyFloor() service to deduct currency and insert a new floor row.
     * 3) Triggers refetch() to refresh the UI with updated floor list.
     *
     * @param nextLevel – the new floor's level (should be highest existing level + 1)
     * @returns the newly created Floor record (from buyFloor), or undefined if invalid params
     */
    const addFloor = useCallback(
        async (nextLevel: number) => {
            // Guard: do nothing if required parameters are missing
            if (!userId || !towerId || !towerType) {
                return;
            }

            // Reset loading & error states
            setLoading(true);
            setError(null);

            try {
                // Perform the purchase + DB insertion
                const newFloor = await buyFloor(userId, towerId, towerType, nextLevel);
                // Reload tower & floor data to reflect the new floor
                await refetch?.();
                return newFloor;
            } catch (e: any) {
                // Capture and store any error messages
                setError(e.message ?? 'Unknown error');
                // Re-throw so calling code can handle as well
                throw e;
            } finally {
                // Always turn off loading state
                setLoading(false);
            }
        },
        // Dependencies: recreate callback whenever these change
        [userId, towerId, towerType, refetch],
    );

    // Expose the addFloor function along with loading & error flags
    return { addFloor, loading, error };
}
