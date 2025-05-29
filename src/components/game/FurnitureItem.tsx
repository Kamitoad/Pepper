import {Text, View} from "react-native";
import React from "react";
import {FurnitureTemplate, UserFurniture} from "../../models/Tower";
import {gameStyles} from "../../styles/gameStyles";

export function FurnitureItem({
                           item,
                       }: {
    item: UserFurniture & { furniture_templates: FurnitureTemplate };
}) {
    return (
        <View
            style={[
                gameStyles.furniture,
                { left: `${item.pos_x}%`, top: `${item.pos_y}%` },
            ]}
        >
            <Text style={gameStyles.furnitureText}>
                {item.furniture_templates.name}
            </Text>
        </View>
    );
}