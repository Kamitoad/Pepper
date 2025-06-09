// A PlacedItem is an InventoryItem with position and floor metadata
import {InventoryItemType} from "./BuildMenu";

export type PlacedItem = InventoryItemType & {
    id: string;
    floorId: string;
    pos_x: number;
    pos_y: number;
};

// HoverState describes the current hover preview on the grid, or null if none
export type HoverState = {
    floorIdx: number;
    cellX: number;
    cellY: number;
    valid: boolean;
} | null;