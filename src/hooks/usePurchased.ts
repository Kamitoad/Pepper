import { useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  togglePurchased,
  loadPurchased,
} from '../services/nutritionPlanner/PurchasedUtils';
import type { PurchaseMap } from '../services/nutritionPlanner/PurchasedUtils';

const STORAGE_KEY = 'globalPurchasedAmounts';

export function usePurchased() {
  const [purchased, setPurchased] = useState<PurchaseMap>({});

  // load once on mount
  useEffect(() => {
    loadPurchased()
      .then(setPurchased)
      .catch(() => setPurchased({}));
  }, []);

  const toggle = useCallback(
    async (name: string, unit: string, amount: number) => {
      const map = await togglePurchased(name, unit, amount);
      setPurchased(map);
    },
    [],
  );

  // clear both state and AsyncStorage
  const clearAll = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setPurchased({});
  }, []);

  return { purchased, toggle, clearAll };
}
