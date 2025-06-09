// src/services/game/furnitureService.ts
import { supabase } from '../../utils/supabase';

/** Möbel aus Inventar löschen */
export async function deleteInventoryItems(
    userId: string,
    inventoryIds: number[]
): Promise<void> {
    const { error } = await supabase
        .from('inventory')
        .delete()
        .match({ profile_id: userId })
        .in('id', inventoryIds);
    if (error) throw error;
}

/** Neues Möbel ins Tower legen; liefert die erzeugten Datensätze mit ID zurück */
export async function insertFurnitureOps(
    userId: string,
    items: { templateId: string; floorId: string; pos_x: number; pos_y: number }[]
): Promise<{ id: string }[]> {
    const { data, error } = await supabase
        .from('user_furniture')
        .insert(
            items.map(i => ({
                profile_id: userId,
                floorid:    i.floorId,
                templateid: i.templateId,
                pos_x:      i.pos_x,
                pos_y:      i.pos_y,
            }))
        )
        .select('id');
    if (error) throw error;
    return data!; // jedes Element hat jetzt .id = UUID
}

/** Möbel aus Tower entfernen */
export async function deleteFurnitureOps(
    furnitureIds: string[]
): Promise<void> {
    const { error } = await supabase
        .from('user_furniture')
        .delete()
        .in('id', furnitureIds);
    if (error) throw error;
}

/** Möbel zurück ins Inventar legen; liefert die neuen Inventory-IDs */
export async function insertInventoryItems(
    userId: string,
    furnitureIds: string[]
): Promise<{ id: number }[]> {
    const { data, error } = await supabase
        .from('inventory')
        .insert(
            furnitureIds.map(fid => ({
                profile_id:    userId,
                furniture_id:  fid,
            }))
        )
        .select('id');
    if (error) throw error;
    return data!; // jedes Element hat jetzt .id = bigint
}

/** Möbel verschieben */
export async function updateFurniturePositions(
    ops: { recordId: string; floorId: string; pos_x: number; pos_y: number }[]
): Promise<void> {
    for (const op of ops) {
        const { error } = await supabase
            .from('user_furniture')
            .update({ floorid: op.floorId, pos_x: op.pos_x, pos_y: op.pos_y })
            .eq('id', op.recordId);
        if (error) throw error;
    }
}
