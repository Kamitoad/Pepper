// src/hooks/useInventory.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { InventoryItemType } from '../components/game/BuildMenu';

export function useInventory(userId?: string, templateType?: string) {
    const [inventory, setInventory] = useState<InventoryItemType[]>([]);
    const [loading, setLoading]     = useState(true);
    const [error,   setError]       = useState<string | null>(null);

    const fetchInventory = useCallback(async () => {
        // warte, bis beide IDs da sind
        if (!userId || !templateType) return;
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
          height,
          type            
        )
      `)
            .eq('profile_id', userId)
            .eq('furniture_templates.type', templateType);

        if (error) setError(error.message);
        else       setInventory(data as InventoryItemType[]);
        setLoading(false);
    }, [userId, templateType]);       // ⬅️  templateType als Dependency!

    useEffect(() => {
        fetchInventory();
    }, [fetchInventory]);

    return { inventory, setInventory, loading, error, refetch: fetchInventory };
}
