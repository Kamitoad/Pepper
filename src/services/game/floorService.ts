import { supabase } from '../../utils/supabase';

const FLOOR_COST = 500; // Kosten pro Etage

/**
 * buyFloor
 *
 * Checks the user's balance for the correct currency,
 * deducts the cost, and inserts a new floor record.
 */
export async function buyFloor(
    userId: string,
    towerId: string,
    towerType: string,
    nextLevel: number,
) {
  // 1) Bestimme currency_id korrekt
  //    todoTower → 1, nutritionTower → 2, mentalHealthTower → 3
  const currencyId =
      towerType === 'todoTower'
          ? 1
          : towerType === 'nutritionTower'
              ? 2
              : towerType === 'mentalHealthTower'
                  ? 3
                  : 1;

  // 2) Lade bestehenden user_currency-Eintrag, falls vorhanden
  const { data: existing, error: fetchErr } = await supabase
      .from('user_currency')
      .select('amount')
      .eq('profile_id', userId)
      .eq('currency_id', currencyId)
      .maybeSingle();  // erlaubt 0 oder 1 Zeile

  if (fetchErr) {
    throw fetchErr; // echtes DB-Problem
  }

  const currentAmount = existing?.amount ?? 0;

  // 3) Prüfe, ob genug Guthaben da ist
  if (currentAmount < FLOOR_COST) {
    throw new Error('Insufficient funds to purchase new floor');
  }

  // 4) Berechne neuen Kontostand
  const newAmount = currentAmount - FLOOR_COST;

  // 5) Wenn es schon einen Eintrag gab → UPDATE, sonst INSERT
  if (existing) {
    const { error: updErr } = await supabase
        .from('user_currency')
        .update({ amount: newAmount })
        .eq('profile_id', userId)
        .eq('currency_id', currencyId);

    if (updErr) {
      throw updErr;
    }
  } else {
    const { error: insErr } = await supabase
        .from('user_currency')
        .insert({
          profile_id:  userId,
          currency_id: currencyId,
          amount:      newAmount,
        });

    if (insErr) {
      throw insErr;
    }
  }

  // 6) Insert new floor record
  const { data: floorRow, error: floorErr } = await supabase
      .from('floors')
      .insert({
        profile_id: userId,
        tower_id:   towerId,
        level:      nextLevel,
      })
      .select('*')
      .single();

  if (floorErr) {
    throw floorErr;
  }

  return floorRow;
}
