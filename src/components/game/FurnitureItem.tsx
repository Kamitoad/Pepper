import { Text, View, StyleSheet } from 'react-native';
import React from 'react';
import { FurnitureTemplate, UserFurniture } from '../../models/Tower';


export function FurnitureItem({
                                  item,
                                  layout,
                                  gridCols,
                                  gridRows,
                              }: {
    item: UserFurniture & { furniture_templates: FurnitureTemplate };
    layout: { width: number; height: number };
    gridCols: number;
    gridRows: number;
}) {
    // Wir wollen links/oben/width/height in Prozent relativ zum Floor‐Container
    // pos_x ∈ [0..gridCols-1], pos_y ∈ [0..gridRows-1]
    // Möbelbreite ∈ [1..gridCols], Möbelhöhe ∈ [1..gridRows]
    const leftPerc = (item.pos_x / gridCols) * 100;
    const topPerc = (item.pos_y / gridRows) * 100;
    const widthPerc = (item.furniture_templates.width / gridCols) * 100;
    const heightPerc = (item.furniture_templates.height / gridRows) * 100;

    return (
        <View
            style={[
                styles.container,
                {
                    left: `${leftPerc}%`,
                    top: `${topPerc}%`,
                    width: `${widthPerc}%`,
                    height: `${heightPerc}%`,
                },
            ]}
        >
            <Text style={styles.text}>
                {item.furniture_templates.name}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        backgroundColor: '#ff0',
        borderColor: '#333',
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    text: {
        fontSize: 12,
        color: '#000',
        textAlign: 'center',
    },
});
