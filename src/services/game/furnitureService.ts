// src/services/game/furnitureService.ts

import { supabase } from '../../utils/supabase';

/**
 * deleteInventoryItems
 *
 * Removes one or more items from the user's inventory.
 *
 * @param userId       – profile_id of the user
 * @param inventoryIds – array of inventory record IDs to delete
 */
export async function deleteInventoryItems(
    userId: string,
    inventoryIds: string[]
): Promise<void> {
    const { error } = await supabase
        .from('inventory')
        .delete()
        // ensure we only delete rows belonging to this user
        .match({ profile_id: userId })
        // filter by the specified inventory record IDs
        .in('id', inventoryIds);

    if (error) {
        // propagate any error to caller
        throw error;
    }
}

/**
 * insertFurnitureOps
 *
 * Inserts new furniture into the tower (user_furniture table) for one or more items.
 * Returns an array of objects containing the newly created record IDs.
 *
 * @param userId – profile_id of the user placing the furniture
 * @param items  – array of objects each specifying:
 *                   - templateId: ID of the furniture template
 *                   - floorId:    ID of the target floor
 *                   - pos_x, pos_y: grid coordinates
 * @returns      – array of { id } where id is the new UUID for each record
 */
export async function insertFurnitureOps(
    userId: string,
    items: { templateId: string; floorId: string; pos_x: number; pos_y: number }[]
): Promise<{ id: string }[]> {
    const { data, error } = await supabase
        .from('user_furniture')
        .insert(
            // map each item into the DB column names
            items.map(i => ({
                profile_id: userId,
                floorid:    i.floorId,
                templateid: i.templateId,
                pos_x:      i.pos_x,
                pos_y:      i.pos_y,
            }))
        )
        // return only the generated 'id' column for each inserted row
        .select('id');

    if (error) {
        throw error;
    }
    // data is non-null by virtue of throwing on error
    return data;
}

/**
 * deleteFurnitureOps
 *
 * Deletes one or more furniture records from the tower.
 *
 * @param furnitureIds – array of user_furniture record IDs to delete
 */
export async function deleteFurnitureOps(
    furnitureIds: string[]
): Promise<void> {
    const { error } = await supabase
        .from('user_furniture')
        .delete()
        // delete all rows whose id is in the provided array
        .in('id', furnitureIds);

    if (error) {
        throw error;
    }
}

/**
 * insertInventoryItems
 *
 * Adds one or more furniture templates back into the user's inventory.
 * Returns an array of objects containing the newly created inventory IDs.
 *
 * @param userId       – profile_id of the user
 * @param furnitureIds – array of furniture_template IDs to insert
 * @returns            – array of { id } where id is the new bigint inventory record ID
 */
export async function insertInventoryItems(
    userId: string,
    furnitureIds: string[]
): Promise<{ id: number }[]> {
    const { data, error } = await supabase
        .from('inventory')
        .insert(
            furnitureIds.map(fid => ({
                profile_id:   userId,
                furniture_id: fid,
            }))
        )
        // return only the generated 'id' for each new inventory record
        .select('id');

    if (error) {
        throw error;
    }
    return data;
}

/**
 * updateFurniturePositions
 *
 * Updates the position and floor for existing furniture records.
 *
 * @param ops – array of operations, each containing:
 *                - recordId: the user_furniture record ID to update
 *                - floorId:  the new floor ID
 *                - pos_x, pos_y: new grid coordinates
 */
export async function updateFurniturePositions(
    ops: { recordId: string; floorId: string; pos_x: number; pos_y: number }[]
): Promise<void> {
    // apply each update in sequence
    for (const op of ops) {
        const { error } = await supabase
            .from('user_furniture')
            .update({
                floorid: op.floorId,
                pos_x:   op.pos_x,
                pos_y:   op.pos_y,
            })
            .eq('id', op.recordId);

        if (error) {
            throw error;
        }
    }
}
