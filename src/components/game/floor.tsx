// src/components/game/Floor.tsx

import React from 'react';
import { Text, View } from 'react-native';
import { gameStyles } from '../../styles/gameStyles';
import { FurnitureItem } from './FurnitureItem';
import { FloorWithFurniture, UserFurniture } from '../../models/Tower';

type FloorProps = {
    floor: FloorWithFurniture;
    width: number;
    height: number;
};

export function Floor({ floor, width, height }: FloorProps) {
    return (
        <View
            style={[gameStyles.floor, { width, height, position: 'relative' }]}
        >
            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {floor.user_furniture.map((u: UserFurniture & { furniture_templates: any }) => (
                <FurnitureItem
                    key={u.id}
                    item={u}
                    layout={{ width, height }}
                    gridCols={10}
                    gridRows={10}
                />
            ))}
        </View>
    );
}
