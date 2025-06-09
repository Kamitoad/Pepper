// src/services/furnitureService.ts
import { supabase } from '../../utils/supabase';

export interface PlaceOp {
  tempId: number;
  floorId: string;
  templateId: string;
  inventoryId: string;
  pos_x: number;
  pos_y: number;
}
export interface RemoveOp {
  recordId: string;
}

export async function insertFurnitureOps(userId: string, ops: PlaceOp[]) {
    const { data, error } = await supabase
        .from('user_furniture')
        .insert(
            ops.map(op => ({
                profile_id: userId,
                floorid:    op.floorId,
                templateid: op.templateId,
                pos_x:      op.pos_x,
                pos_y:      op.pos_y,
            }))
        )
        .select('id');
    if (error) {
        console.error('[furnitureService] ERROR', error);
        throw error;
    }
    return data;  // ist jetzt ein Array, nicht null
}


export async function deleteInventoryItems(
    userId: string,
    inventoryIds: string[]
): Promise<void> {
    console.log('[furnitureService] deleteInventoryItems', inventoryIds);
    const { error } = await supabase
        .from('inventory')
        .delete()
        .match({ profile_id: userId })
        .in('id', inventoryIds);
    if (error) {
        console.error('[furnitureService] deleteInventoryItems ERROR', error);
        throw error;
    }
    console.log('[furnitureService] deleteInventoryItems OK');
}


export async function deleteFurnitureOps(ops: RemoveOp[]): Promise<void> {
  const { error } = await supabase
    .from('user_furniture')
    .delete()
    .in(
      'uuid',
      ops.map(o => o.recordId),
    );
  if (error) throw error;
}
