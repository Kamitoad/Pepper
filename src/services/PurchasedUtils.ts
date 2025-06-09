import AsyncStorage from '@react-native-async-storage/async-storage';

export type PurchaseMap = Record<string, Record<string, number>>;

const KEY = 'globalPurchasedAmounts';

/** Load the globally purchased ingredients */
export async function loadPurchased(): Promise<PurchaseMap> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PurchaseMap;
  } catch {
    return {};
  }
}

/** Save the globally purchased ingredients */
export async function savePurchased(map: PurchaseMap): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(map));
}

/**
 * Toggle a specific amount for a given ingredient and unit.
 * If the amount is already marked as purchased, it will be subtracted (unchecked).
 * If not, it will be added (checked).
 * @param name Ingredient name
 * @param unit Unit of the ingredient (e.g., "g", "cups", ...)
 * @param amount Amount to toggle
 * @returns Updated PurchaseMap
 */
export async function togglePurchased(
    name: string,
    unit: string,
    amount: number,
): Promise<PurchaseMap> {
  const map = await loadPurchased();
  if (!map[name]) map[name] = {};
  const have = map[name][unit] || 0;

  // If already purchased in required amount or more, subtract it; otherwise add it
  map[name][unit] = have >= amount ? have - amount : have + amount;

  // Clean up zero values to avoid clutter
  if (map[name][unit] === 0) {
    delete map[name][unit];
    if (Object.keys(map[name]).length === 0) {
      delete map[name];
    }
  }

  await savePurchased(map);
  return map;
}
