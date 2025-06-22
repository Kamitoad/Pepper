// src/components/game/WallpaperPicker.tsx
import React from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Image,
} from 'react-native';
import { useWallpaperTemplates } from '../../hooks/useWallpaperTemplates';
import { WallAssetMap } from '../../models/WallAssetMap'; // map wall_key → local image

const BASE_FLOOR_PRICE = 1000;
const NutritionIcon = require('../../../src/assets/icons/nutrition.png');
const RegularIcon  = require('../../../src/assets/icons/regular.png');

interface Props {
    visible: boolean;
    towerType: string;
    onSelect: (wallKey: string) => void;
    onCancel: () => void;
}

export default function WallpaperPicker({
                                            visible,
                                            towerType,
                                            onSelect,
                                            onCancel,
                                        }: Props) {
    const { templates, loading, error } = useWallpaperTemplates(towerType);
    const currencyIcon = towerType === 'nutritionTower'
        ? NutritionIcon
        : RegularIcon;

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={s.backdrop}>
                <View style={s.container}>
                    <Text style={s.title}>Neue Etage kaufen</Text>
                    {loading && <ActivityIndicator />}
                    {error && <Text style={s.error}>{error}</Text>}
                    {!loading && !error && (
                        <FlatList
                            data={templates}
                            keyExtractor={t => t.asset_key}
                            numColumns={2}
                            contentContainerStyle={s.list}
                            renderItem={({ item }) => {
                                const source = WallAssetMap[item.asset_key];
                                const totalPrice = BASE_FLOOR_PRICE + item.price;
                                return (
                                    <TouchableOpacity
                                        style={s.item}
                                        onPress={() => onSelect(item.asset_key)}
                                    >
                                        {source
                                            ? <Image source={source} style={s.image} />
                                            : <Text>Keine Vorschau</Text>
                                        }
                                        <Text style={s.label}>{item.name}</Text>
                                        <View style={s.priceRow}>
                                            <Image
                                                source={currencyIcon}
                                                style={s.currencyIcon}
                                            />
                                            <Text style={s.price}>
                                                {totalPrice}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    )}
                    <TouchableOpacity style={s.cancel} onPress={onCancel}>
                        <Text>Abbrechen</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        padding: 16,
    },
    container: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 16,
        maxHeight: '80%',
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
    },
    error: {
        color: 'red',
        marginVertical: 8,
    },
    list: {
        paddingBottom: 8,
    },
    item: {
        flex: 1,
        margin: 8,
        alignItems: 'center',
    },
    image: {
        width: 100,
        height: 100,
        resizeMode: 'cover',
        borderRadius: 4,
    },
    label: {
        marginTop: 4,
        textAlign: 'center',
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    currencyIcon: {
        width: 16,
        height: 16,
        marginRight: 4,
    },
    price: {
        fontWeight: '600',
        color: '#333',
    },
    cancel: {
        marginTop: 12,
        alignSelf: 'flex-end',
    },
});
