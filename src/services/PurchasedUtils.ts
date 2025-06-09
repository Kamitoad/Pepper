// src/services/PurchasedUtils.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

// { [ingredientName]: { [unit]: purchasedAmount } }
export type PurchaseMap = Record<string, Record<string, number>>;

const KEY = 'globalPurchasedAmounts';

/** Lade die global gekauften Mengen */
export async function loadPurchased(): Promise<PurchaseMap> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PurchaseMap;
  } catch {
    return {};
  }
}

/** Speichere die global gekauften Mengen */
export async function savePurchased(map: PurchaseMap): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(map));
}

/**
 * Toggelt (hinzufügen/entfernen) einer bestimmten Menge
 * @param name Zutatenname
 * @param unit Einheit ("g", "cups", ...)
 * @param amount Menge
 */
export async function togglePurchased(
  name: string,
  unit: string,
  amount: number,
): Promise<PurchaseMap> {
  const map = await loadPurchased();
  if (!map[name]) map[name] = {};
  const have = map[name][unit] || 0;
  // wenn bereits >= amount, Entfernen, sonst Hinzufügen
  map[name][unit] = have >= amount ? have - amount : have + amount;
  // falls 0 geworden, löschen
  if (map[name][unit] === 0) {
    delete map[name][unit];
    if (Object.keys(map[name]).length === 0) {
      delete map[name];
    }
  }
  await savePurchased(map);
  return map;
}
