
export type Tower = {
    id: string;
    name: string;
    type: 'todoTower' | 'nutritionTower' | 'mentalHealthTower';
    pos_x: number;
    pos_y: number;
    created_at: string;
};

// src/models/UserFurniture.ts
export type UserFurniture = {
    id: string;
    userid: string;        // FK → profiles(id)
    floorid: string;       // FK → floors(id)
    templateid: string;    // FK → furniture_templates(id)
    purchased: boolean;     // nur true wird mitgeladen
    pos_x: number;          // Prozent innerhalb des Floors
    pos_y: number;
    furniture_templates: FurnitureTemplate; // via `select('*, furniture_templates(*)')`
};

// src/models/FurnitureTemplate.ts
export type FurnitureTemplate = {
    id: string;
    name: string;
    type: 'todoFloor' | 'nutritionFloor' | 'mentalHealthFloor';
    width: number;      // Einheiten im Floor-Coordinate-System
    height: number;     // Einheiten im Floor-Coordinate-System
    asset_url?: string; // Bild-Pfad
};

// src/models/Floor.ts
export type Floor = {
    id: string;
    userid: string;    // FK → profiles(id)
    towerid: string;   // FK → towers(id)
    level: number;      // Etagen-Nummer (1,2,3,…)
};

export type FloorWithFurniture = Floor & {
    user_furniture: (UserFurniture & { furniture_templates: FurnitureTemplate })[];
};

