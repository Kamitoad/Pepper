import { useState, useCallback, useEffect } from 'react';
import {
  togglePurchased,
  loadPurchased,
} from '../services/nutritionPlanner/PurchasedUtils';
import type { PurchaseMap } from '../services/nutritionPlanner/PurchasedUtils';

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

  const clearAll = useCallback(async () => {
    setPurchased({});
  }, []);

  return { purchased, toggle, clearAll };
}
