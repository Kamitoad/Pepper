import { useState, useEffect } from 'react';
import { supabase} from "../utils/supabase";
import { Tower, FloorWithFurniture } from '../models/Tower';

export function useTowerData(towerId?: string, userId?: string) {
    const [tower, setTower] = useState<Tower | null>(null);
    const [floors, setFloors] = useState<FloorWithFurniture[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        if (!towerId || !userId) {
            setLoading(false);
            return;
        }

        (async () => {
            try {
                // 1) get Tower
                const { data: towerData, error: towerErr } = await supabase
                    .from<Tower>('towers')
                    .select('*')
                    .eq('id', towerId)
                    .single();
                if (towerErr) throw towerErr;
                setTower(towerData);

                // 2) Get Floors and furniture templates
                const { data: floorsData, error: floorsErr } = await supabase
                    .from<FloorWithFurniture>('floors')
                    .select(`
            *,
            user_furniture (
              id,
              floorid,
              pos_x,
              pos_y,
              purchased,
              furniture_templates (
                id,
                name,
                width,
                height,
                asseturl
              )
            )
          `)
                    .eq('towerid', towerId)
                    .eq('userid', userId)
                    .order('level', { ascending: true });
                if (floorsErr) throw floorsErr;

                // only bought furnitures
                const enriched = (floorsData || []).map(fl => ({
                    ...fl,
                    user_furniture: fl.user_furniture.filter(u => u.purchased),
                }));
                setFloors(enriched);
            } catch (err) {
                console.error('Fetch-Fehler in useTowerData:', err);
                setError(err as Error);
            } finally {
                setLoading(false);
            }
        })();
    }, [towerId, userId]);

    return { tower, floors, loading, error };
}
