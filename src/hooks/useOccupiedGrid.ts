// src/hooks/useOccupiedGrid.ts
import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import type { PlacedItem } from '../../app/(app)/game/[towerId]';
import { FloorWithFurniture } from '../models/Tower';

export function useOccupiedGrid(
  floors: FloorWithFurniture[],
  placedItems: PlacedItem[],
) {
  const occupied = useSharedValue<boolean[][][]>([]);

  useEffect(() => {
    const F = floors.length;
    const grid: boolean[][][] = Array.from({ length: F }, () =>
      Array.from({ length: 10 }, () => Array(10).fill(false)),
    );

    // Backend-Möbel
    floors.forEach((fl, fIdx) => {
      fl.user_furniture.forEach(u => {
        const { width, height } = u.furniture_templates;
        for (let dy = 0; dy < height; dy++) {
          for (let dx = 0; dx < width; dx++) {
            const x = u.pos_x + dx,
              y = u.pos_y + dy;
            if (x >= 0 && x < 10 && y >= 0 && y < 10) grid[fIdx][y][x] = true;
          }
        }
      });
    });

    // Lokal platzierte Möbel
    placedItems.forEach(pi => {
      const fIdx = floors.findIndex(f => f.id === pi.floorId);
      if (fIdx < 0) return;
      const { width, height } = pi.furniture_templates;
      for (let dy = 0; dy < height; dy++) {
        for (let dx = 0; dx < width; dx++) {
          const x = pi.pos_x + dx,
            y = pi.pos_y + dy;
          if (x >= 0 && x < 10 && y >= 0 && y < 10) grid[fIdx][y][x] = true;
        }
      }
    });

    occupied.value = grid;
  }, [floors, placedItems]);

  return occupied;
}
