// src/hooks/useWallpaperTemplates.ts
import { useState, useEffect } from 'react';
import { supabase } from '../utils/supabase';
import {FurnitureTemplate} from "../models/Tower";

/**
 * Lädt alle Einträge aus furniture_templates,
 * deren `type` dem TowerType entspricht.
 */
export function useWallpaperTemplates(towerType: string) {
    const [templates, setTemplates] = useState<FurnitureTemplate[]>([]);
    const [loading, setLoading]     = useState(true);
    const [error, setError]         = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        supabase
            .from('furniture_templates')
            .select('*')
            .eq('type', towerType)
            .then(({ data, error }) => {
                if (error) setError(error.message);
                else setTemplates(data ?? []);
            })
            .finally(() => setLoading(false));
    }, [towerType]);

    return { templates, loading, error };
}
