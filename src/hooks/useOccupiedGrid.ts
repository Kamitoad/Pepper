// src/hooks/useOccupiedGrid.ts

import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { PlacedItem} from "../models/DragAndDrop";
import { FloorWithFurniture } from '../models/Tower';

/**
 * Hook: useOccupiedGrid
 *
 * Computes a sharedValue 3D boolean array [floor][row][col] indicating
 * which grid cells on each floor are currently occupied by furniture.
 *
 * @param floors       – array of FloorWithFurniture, defines number of floors
 * @param placedItems  – array of PlacedItem, the current single source of truth
 * @returns Animated.SharedValue<boolean[][][]> – updated whenever floors or placedItems change
 */
export function useOccupiedGrid(
    floors: FloorWithFurniture[],
    placedItems: PlacedItem[],
) {
  // Shared animated value so other worklets can read occupancy
  const occupied = useSharedValue<boolean[][][]>([]);

  useEffect(() => {
    // Number of floors
    const floorCount = floors.length;

    // Initialize a 3D grid [floor][10 rows][10 cols] with all false
    const grid: boolean[][][] = Array.from(
        { length: floorCount },
        () => Array.from({ length: 10 }, () => Array(10).fill(false))
    );

    // Iterate only over placedItems (our single source of truth)
    placedItems.forEach(item => {
      // Find the index of the item's floor in the floors array
      const floorIndex = floors.findIndex(f => f.id === item.floorId);
      if (floorIndex < 0) return;  // skip if floor not found

      const { width, height } = item.furniture_templates;
      // Mark each cell covered by the item as occupied
      for (let dy = 0; dy < height; dy++) {
        for (let dx = 0; dx < width; dx++) {
          const x = item.pos_x + dx;
          const y = item.pos_y + dy;
          // Only mark if within valid grid bounds
          if (x >= 0 && x < 10 && y >= 0 && y < 10) {
            grid[floorIndex][y][x] = true;
          }
        }
      }
    });

    // Update the shared value so consumers reactively get the new grid
    occupied.value = grid;
  }, [
    // Re-run effect if floor count changes or placedItems array changes
    floors.length,
    placedItems,
  ]);

  return occupied;
}
