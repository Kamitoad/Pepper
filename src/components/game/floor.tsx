import {Text, View} from "react-native";
import {gameStyles} from "../../styles/gameStyles";
import {FurnitureItem} from "./FurnitureItem";
import React from "react";
import {FloorWithFurniture} from "../../models/Tower";

export function Floor({
                       floor,
                       width,
                       height,
                   }: {
    floor: FloorWithFurniture;
    width: number;
    height: number;
}) {
    return (
        <View style={[gameStyles.floor, { width, height }]}>
            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>
            {floor.user_furniture.map((u) => (
                <FurnitureItem key={u.id} item={u} />
            ))}
        </View>
    );
}