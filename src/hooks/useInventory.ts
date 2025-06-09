// src/hooks/useInventory.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { InventoryItemType } from '../components/game/BuildMenu';

export function useInventory(userId?: string) {
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    const [loading, setLoading]     = useState(true);
    const [error, setError]         = useState<string | null>(null);

    const fetchInventory = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        const { data, error } = await supabase
            .from('inventory')
            .select(`
        id,
        furniture_id,
        furniture_templates!inner(
          name,
          position_type,
          width,
          height
        )
      `)
            .eq('profile_id', userId);

        if (error) {
            setError(error.message);
        } else {
            setInventory(data as InventoryItemType[]);
        }
        setLoading(false);
    }, [userId]);

    // beim Mount & wenn userId sich ändert
    useEffect(() => {
        fetchInventory();
    }, [fetchInventory]);

    return {
        inventory,
        setInventory,
        loading,
        error,
        refetch: fetchInventory,    // <-- hier kommt die neue Funktion
    };
}
