// src/services/game/floorService.ts
import { supabase } from '../../utils/supabase';

const FLOOR_COST = 500;

/**
 * buyFloor
 * @param userId    – profile_id
 * @param towerId   – ID der Tower-Zeile
 * @param towerType – z.B. 'todoTower' | 'nutritionTower'
 * @param nextLevel – Level-Nummer der neuen Etage
 * @param wallKey   – asset_key der gewählten Tapete
 */
export async function buyFloor(
    userId: string,
    towerId: string,
    towerType: string,
    nextLevel: number,
    wallKey: string,
) {
  // currencyId-Mapping
  const currencyId =
      towerType === 'todoTower'
          ? 1
          : towerType === 'nutritionTower'
              ? 2
              : 3;

  // Kontostand holen (maybeSingle erlaubt keine Zeile)
  const { data: existing, error: fetchErr } = await supabase
      .from('user_currency')
      .select('amount')
      .eq('profile_id', userId)
      .eq('currency_id', currencyId)
      .maybeSingle();
  if (fetchErr) throw fetchErr;

  const currentAmount = existing?.amount ?? 0;
  if (currentAmount < FLOOR_COST) {
    throw new Error('Insufficient funds to purchase new floor');
  }
  const newAmount = currentAmount - FLOOR_COST;

  // UPDATE oder INSERT je nach Existenz
  if (existing) {
    const { error: updErr } = await supabase
        .from('user_currency')
        .update({ amount: newAmount })
        .eq('profile_id', userId)
        .eq('currency_id', currencyId);
    if (updErr) throw updErr;
  } else {
    const { error: insErr } = await supabase
        .from('user_currency')
        .insert({
          profile_id:  userId,
          currency_id: currencyId,
          amount:      newAmount,
        });
    if (insErr) throw insErr;
  }

  // Neue Etage mit wall_key speichern
  const { data: floorRow, error: floorErr } = await supabase
      .from('floors')
      .insert({
        profile_id: userId,
        tower_id:   towerId,
        level:      nextLevel,
        wall_key:   wallKey,       // neu
      })
      .select('*')
      .single();
  if (floorErr) throw floorErr;

  return floorRow;
}


