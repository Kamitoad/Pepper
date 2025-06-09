import {supabase} from "../../utils/supabase";
const FLOOR_COST = 500;

export async function buyFloor(
    userId: string,
    towerId: string,
    towerType: 'todoTower' | 'mentalHealthTower' | 'nutritionTower',
    nextLevel: number,
) {
    const currencyId =
        towerType === 'todoTower'         ? 1 :
            towerType === 'mentalHealthTower' ? 2 : 3;

    // 1) aktuellen Betrag lesen
    const { data: cur, error: curErr } = await supabase
        .from('user_currency')
        .select('amount')
        .eq('profile_id', userId)
        .eq('currency_id', currencyId)
        .single();
    if (curErr) throw curErr;

    if (cur.amount < FLOOR_COST) throw new Error('Zu wenig Währung');

    // 2) neuen Betrag zurückschreiben
    const newAmount = cur.amount - FLOOR_COST;
    const { error: updErr } = await supabase
        .from('user_currency')
        .update({ amount: newAmount })
        .eq('profile_id', userId)
        .eq('currency_id', currencyId);
    if (updErr) throw updErr;

    // 3) Floor anlegen
    const { data: floorRow, error: floorErr } = await supabase
        .from('floors')
        .insert({
            profile_id: userId,
            towerid:    towerId,
            level:      nextLevel,
        })
        .select('*')
        .single();
    if (floorErr) throw floorErr;

    return floorRow;                 // wird im Hook nicht weiter genutzt,
                                     //  aber du könntest ihn zurückgeben
}
