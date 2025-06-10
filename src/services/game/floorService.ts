import { supabase } from "../../utils/supabase";

const FLOOR_COST = 500; // Cost in currency units to buy one floor

/**
 * buyFloor
 *
 * Checks the user's current balance, deducts the floor cost,
 * and then creates a new floor record in the database.
 *
 * @param userId     – the profile_id of the user making the purchase
 * @param towerId    – the ID of the tower to which the new floor will be added
 * @param towerType  – the type of tower (used to select the correct currency_id)
 * @param nextLevel  – the level number for the new floor (e.g., highest existing level + 1)
 * @returns the newly inserted floor record
 * @throws Error if the user has insufficient funds or if any database operation fails
 */
export async function buyFloor(
    userId: string,
    towerId: string,
    towerType: string,
    nextLevel: number,
) {
    // Determine the currency_id based on the towerType
    // 1 = todoTower, 2 = mentalHealthTower, 3 = nutritionTower
    const currencyId =
        towerType === 'todoTower'          ? 1 :
            towerType === 'mentalHealthTower'  ? 2 : 3;

    // 1) Fetch the user's current currency amount
    const { data: cur, error: curErr } = await supabase
        .from('user_currency')
        .select('amount')
        .eq('profile_id', userId)
        .eq('currency_id', currencyId)
        .single();
    if (curErr) {
        // Throw if there was an error reading the balance
        throw curErr;
    }

    // Check if the user has enough currency to buy the floor
    if (cur.amount < FLOOR_COST) {
        throw new Error('Insufficient funds to purchase new floor');
    }

    // 2) Deduct the cost from the user's balance
    const newAmount = cur.amount - FLOOR_COST;
    const { error: updErr } = await supabase
        .from('user_currency')
        .update({ amount: newAmount })
        .eq('profile_id', userId)
        .eq('currency_id', currencyId);
    if (updErr) {
        // Throw if there was an error updating the balance
        throw updErr;
    }

    // 3) Insert the new floor into the floors table
    const { data: floorRow, error: floorErr } = await supabase
        .from('floors')
        .insert({
            profile_id: userId,  // link floor to the user
            towerid:    towerId, // link floor to the tower
            level:      nextLevel,
        })
        .select('*')
        .single();
    if (floorErr) {
        // Throw if there was an error inserting the floor
        throw floorErr;
    }

    // Return the newly created floor record to the caller
    return floorRow;
}
