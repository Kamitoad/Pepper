import { useState, useEffect } from 'react';
import { supabase } from '../utils/supabase';
import { InventoryItemType } from '../components/game/BuildMenu';

export function useInventory(userId: string | undefined) {
  const [inventory, setInventory] = useState<InventoryItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from<InventoryItemType>('inventory')
        .select(
          `
          id,
          furniture_id,
          furniture_templates ( name, position_type, width, height )
        `,
        )
        .eq('profile_id', userId);

      if (error) {
        setError(error.message);
        setInventory([]);
      } else {
        setInventory(data || []);
      }
      setLoading(false);
    })();
  }, [userId]);

  return { inventory, setInventory, loading, error };
}
