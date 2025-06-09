// src/hooks/useInventory.ts

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { InventoryItemType} from "../models/BuildMenu";

/**
 * Custom hook to fetch and manage the user's inventory,
 * filtered by a specific furniture template type.
 *
 * @param userId        – the current user's ID (profile_id in DB)
 * @param templateType  – the required furniture_templates.type (e.g. 'todoFloor', 'mentalHealthFloor', 'nutritionFloor')
 *
 * @returns {
 *   inventory: InventoryItemType[],    // array of inventory items matching the filter
 *   setInventory: React.Dispatch,       // setter to override inventory manually
 *   loading: boolean,                   // true while the fetch is in progress
 *   error: string | null,               // error message if the fetch failed
 *   refetch: () => Promise<void>        // function to re-trigger the fetch
 * }
 */
export function useInventory(userId?: string, templateType?: string) {
    // Local state for the fetched inventory array
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    // Loading flag to show spinners or disable UI while fetching
    const [loading, setLoading]     = useState(true);
    // Error message, if any occurs during fetch
    const [error, setError]         = useState<string | null>(null);

    /**
     * fetchInventory
     *
     * Performs the actual Supabase query:
     * - Waits until both userId and templateType are defined
     * - Selects inventory rows, joining the furniture_templates metadata
     * - Filters by profile_id and by templateType
     * - Updates loading, inventory, and error state accordingly
     */
    const fetchInventory = useCallback(async () => {
        // Do nothing until we have both the user ID and the templateType to filter by
        if (!userId || !templateType) {
            return;
        }

        setLoading(true);
        setError(null);

        // Query the inventory table and inner-join furniture_templates
        const { data, error: fetchError } = await supabase
            .from('inventory')
            .select(`
        id,
        furniture_id,
        furniture_templates!inner(
          name,
          position_type,
          width,
          height,
          type
        )
      `)
            .eq('profile_id', userId)
            .eq('furniture_templates.type', templateType);

        // Handle errors or update the inventory state
        if (fetchError) {
            setError(fetchError.message);
        } else {
            setInventory(data as unknown as InventoryItemType[]);
        }

        setLoading(false);
    }, [userId, templateType]); // re-create callback whenever userId or templateType changes

    /**
     * useEffect to trigger the initial fetch and any time fetchInventory changes.
     */
    useEffect(() => {
        fetchInventory();
    }, [fetchInventory]);

    // Return state and the refetch function for external triggers
    return {
        inventory,
        setInventory,
        loading,
        error,
        refetch: fetchInventory,
    };
}
