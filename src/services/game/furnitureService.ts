// src/services/furnitureService.ts
import { supabase } from '../../utils/supabase';

export interface PlaceOp {
  tempId: number;
  floorId: string;
  templateId: string;
  pos_x: number;
  pos_y: number;
}
export interface RemoveOp {
  recordId: string;
}

export async function insertFurnitureOps(
  userId: string,
  ops: PlaceOp[],
): Promise<{ uuid: string; client_temp_id: number }[]> {
  const { data, error } = await supabase
    .from('user_furniture')
    .insert(
      ops.map(op => ({
        floorid: op.floorId,
        profile_id: userId,
        templateid: op.templateId,
        pos_x: op.pos_x,
        pos_y: op.pos_y,
        client_temp_id: op.tempId,
      })),
    )
    .select('uuid, client_temp_id');
  if (error) throw error;
  return data!;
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
