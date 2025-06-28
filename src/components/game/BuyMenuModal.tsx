// src/components/game/BuyMenuModal.tsx
import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Alert,
    Image,
    LayoutAnimation,
    UIManager,
    Platform,
    Animated,
} from 'react-native';
import { Button } from 'react-native-paper';
import {
    getFurnitureBuyMenu,
    getInventoryCounts,
    putItemInventory,
    checkCurrency,
} from '../../services/furniture';
import CurrencyDisplay from '../CurrencyDisplay';
import { assetMap } from '../../models/AssetMap';

interface Props {
    visible: boolean;
    towerType: string;
    currencyId: number;
    onClose: () => void;
    /** führt nur Background-Refetch im Parent aus; Modal bleibt offen */
    onBuySuccess: () => void;
}

// Android: LayoutAnimation aktivieren
if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

export default function BuyMenuModal({
                                         visible,
                                         towerType,
                                         currencyId,
                                         onClose,
                                         onBuySuccess,
                                     }: Props) {
    const [furnitures, setFurnitures] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [counts, setCounts] = useState<Record<string, number>>({});
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Einmaliges Laden beim Öffnen
    useEffect(() => {
        if (!visible) return;
        setLoading(true);
        (async () => {
            try {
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
    }, [visible, towerType]);

    const buyItem = async (item: any) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setCounts(prev => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }));

        const ok = await checkCurrency(item.price, item.type);
        if (!ok) {
            Alert.alert('Zu wenig Geld', 'Du hast nicht genügend Währung.');
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setCounts(prev => ({
                ...prev,
                [item.id]: Math.max((prev[item.id] || 1) - 1, 0),
            }));
            return;
        }

        try {
            await putItemInventory(item.id);
            // trigger CurrencyDisplay bounce
            setRefreshTrigger(t => t + 1);
            // inform parent to refetch inventory silently
            onBuySuccess();
        } catch (e: any) {
            Alert.alert('Fehler', e.message);
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setCounts(prev => ({
                ...prev,
                [item.id]: Math.max((prev[item.id] || 1) - 1, 0),
            }));
        }
    };

    const renderTile = ({ item }: { item: any }) => (
        <FurnitureTile
            item={item}
            count={counts[item.id] ?? 0}
            onBuy={() => buyItem(item)}
        />
    );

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
                            renderItem={renderTile}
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

// Einzelne Kachel mit Count-Bounce
function FurnitureTile({
                           item,
                           count,
                           onBuy,
                       }: {
    item: any;
    count: number;
    onBuy: () => void;
}) {
    const scale = useRef(new Animated.Value(1)).current;
    const prevCount = useRef(count);

    useEffect(() => {
        if (count !== prevCount.current) {
            Animated.sequence([
                Animated.spring(scale, { toValue: 1.3, useNativeDriver: true }),
                Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
            ]).start();
            prevCount.current = count;
        }
    }, [count]);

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
            <Animated.Text
                style={[
                    s.itemCount,
                    { transform: [{ scale }] },
                ]}
            >
                Bestand: {count}
            </Animated.Text>
            <Button mode="contained" onPress={onBuy} compact>
                Kaufen
            </Button>
        </View>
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
        backgroundColor: '#ecdfd8',
        borderRadius: 22,
        borderColor: '#111c2d',
        borderStyle: 'solid',
        borderWidth: 4,
        padding: 16,
        maxHeight: '80%',
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 12,
    },
    list: { paddingVertical: 8 },
    tile: {
        flex: 1,
        margin: 8,
        padding: 8,
        alignItems: 'center',
        backgroundColor: '#d4b8a8',
        borderRadius: 20,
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
    itemName: { fontSize: 14, fontWeight: '500', textAlign: 'center' },
    itemPrice: { fontSize: 14, fontWeight: '600', marginTop: 4 },
    itemCount: { fontSize: 12, color: '#666', marginBottom: 8 },
    closeBtn: {
        marginTop: 12,
    },
});
