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
  profile_id: string; // FK → profiles(id)
  floor_id: string; // FK → floors(id)
  furniture_id: string; // FK → furniture_templates(id)
  templateid: string;
  purchased: boolean; // nur true wird mitgeladen
  pos_x: number; // Prozent innerhalb des Floors
  pos_y: number;
  furniture_templates: FurnitureTemplate; // via `select('*, furniture_templates(*)')`
};

// src/models/FurnitureTemplate.ts
export type FurnitureTemplate = {
  price: number;
  id: string;
  name: string;
  type: 'todoFloor' | 'nutritionFloor' | 'mentalHealthFloor';
  width: number;
  height: number;
  asset_key: string;
};

// src/models/Floor.ts
export type Floor = {
  id: string;
  type: string;
  profile_id: string;
  towerid: string;
  level: number;
};

export type FloorWithFurniture = Floor & {
  user_furniture: (UserFurniture & {
    furniture_templates: FurnitureTemplate;
  })[];
};
