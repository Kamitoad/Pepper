// src/components/game/BuyMenuModal.tsx
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Image,
} from 'react-native';
import { Button } from 'react-native-paper';
import {
    getFurnitureBuyMenu,
    getInventoryCounts,
    putItemInventory,
    checkCurrency,
} from '../../services/furniture';
import CurrencyDisplay from '../CurrencyDisplay';
import {assetMap} from "../../models/AssetMap";

interface Props {
    visible: boolean;
    towerType: string;
    currencyId: number;
    onClose: () => void;
}

export default function BuyMenuModal({
                                         visible,
                                         towerType,
                                         currencyId,
                                         onClose,
                                     }: Props) {
    const [furnitures, setFurnitures] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [counts, setCounts] = useState<Record<string, number>>({});
    const [refreshTrigger, setRefresh] = useState(0);

    useEffect(() => {
        if (!visible) return;
        setLoading(true);
        (async () => {
            try {
                // holt nur items vom passenden Typ (todoFloor / nutritionFloor / mentalHealthFloor)
                const data = await getFurnitureBuyMenu(towerType);
                setFurnitures(data);

                const ids = data.map(i => i.id);
                const cnt = await getInventoryCounts(ids);
                setCounts(cnt);
            } catch (e: any) {
                Alert.alert('Fehler', e.message);
            } finally {
                setLoading(false);
            }
        })();
    }, [visible, towerType, refreshTrigger]);

    const buyItem = async (item: {
        id: string;
        price: number;
        type: string;
        asset_key: string;
    }) => {
        try {
            const ok = await checkCurrency(item.price, item.type);
            if (!ok) {
                Alert.alert('Zu wenig Geld', 'Du hast nicht genügend Währung.');
                return;
            }
            await putItemInventory(item.id);
            setRefresh(r => r + 1);
            const newCnt = await getInventoryCounts([item.id]);
            setCounts(prev => ({ ...prev, [item.id]: newCnt[item.id] || 0 }));
        } catch (e: any) {
            Alert.alert('Fehler', e.message);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={s.backdrop}>
                <View style={s.container}>
                    <Text style={s.title}>Möbel kaufen</Text>
                    <CurrencyDisplay
                        currencyId={currencyId}
                        refreshTrigger={refreshTrigger}
                    />

                    {loading ? (
                        <ActivityIndicator size="large" style={{ marginTop: 16 }} />
                    ) : (
                        <FlatList
                            data={furnitures}
                            keyExtractor={f => f.id}
                            numColumns={2}
                            contentContainerStyle={s.list}
                            renderItem={({ item }) => {
                                const imgSrc = assetMap[item.asset_key];
                                return (
                                    <View style={s.tile}>
                                        {imgSrc ? (
                                            <Image source={imgSrc} style={s.tileImage} />
                                        ) : (
                                            <View style={[s.tileImage, s.noImage]}>
                                                <Text>?</Text>
                                            </View>
                                        )}
                                        <Text style={s.itemName}>{item.name}</Text>
                                        <Text style={s.itemPrice}>Preis: {item.price}</Text>
                                        <Text style={s.itemCount}>
                                            Bestand: {counts[item.id] ?? 0}
                                        </Text>
                                        <Button
                                            mode="contained"
                                            onPress={() => buyItem(item)}
                                            compact
                                        >
                                            Kaufen
                                        </Button>
                                    </View>
                                );
                            }}
                        />
                    )}

                    <Button onPress={onClose} style={s.closeBtn}>
                        Schließen
                    </Button>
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
        fontSize: 20,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 12,
    },
    list: {
        paddingVertical: 8,
    },
    tile: {
        flex: 1,
        margin: 8,
        padding: 8,
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        borderRadius: 8,
    },
    tileImage: {
        width: 80,
        height: 80,
        resizeMode: 'contain',
        marginBottom: 8,
    },
    noImage: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#ddd',
    },
    itemName: {
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
    },
    itemPrice: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 4,
    },
    itemCount: {
        fontSize: 12,
        color: '#666',
        marginBottom: 8,
    },
    closeBtn: {
        marginTop: 12,
    },
});
