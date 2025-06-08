// src/components/game/Floor.tsx

import React from 'react';
import { Text, View } from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import { FurnitureItem } from './FurnitureItem';
import GridOverlay from './GridOverlay';
import { FloorWithFurniture, UserFurniture } from '../../models/Tower';
import type { InventoryItemType } from './BuildMenu';

type FloorProps = {
    floor: FloorWithFurniture;
    width: number;
    height: number;
    buildMode?: boolean;
    // lokal platzierte Items
    placedItems?: Array<
        InventoryItemType & { floorId: string; pos_x: number; pos_y: number }
    >;
};

export function Floor({
                          floor,
                          width,
                          height,
                          buildMode = false,
                          placedItems = [],
                      }: FloorProps) {
    return (
        <View
            style={[gameStyles.floor, { width, height, position: 'relative' }]}
        >
            {buildMode && (
                <GridOverlay width={width} height={height} cols={10} rows={10} />
            )}

            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {/* bereits im Backend gespeicherte Möbel */}
            {floor.user_furniture.map((u: UserFurniture & { furniture_templates: any }) => (
                <FurnitureItem
                    key={`db-${u.id}`}
                    item={u}
                    layout={{ width, height }}
                    gridCols={10}
                    gridRows={10}
                />
            ))}

            {/* lokal platzierte Möbel */}
            {placedItems.map((pi) => (
                <FurnitureItem
                    key={`local-${pi.id}`}
                    item={{
                        ...pi,
                        // Form anpassen: UserFurniture erwartet pos_x/pos_y und furniture_templates
                        pos_x: pi.pos_x,
                        pos_y: pi.pos_y,
                        furniture_templates: pi.furniture_templates,
                    }}
                    layout={{ width, height }}
                    gridCols={10}
                    gridRows={10}
                />
            ))}
        </View>
    );
}
