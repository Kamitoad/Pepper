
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
  /** Whether the modal is visible */
  visible: boolean;
  /** Identifier of the tower type (e.g. "officeTower") */
  towerType: string;
  /** ID of the currency to display */
  currencyId: number;
  /** Callback fired when the user closes the modal */
  onClose: () => void;
  /**
   * Callback to notify parent for a silent inventory refetch
   * after a successful buy; does not close this modal.
   */
  onBuySuccess: () => void;
}

// Enable Android LayoutAnimation
if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

/**
 * Modal component that displays a grid of furniture items available for purchase.
 * Shows the current currency amount and live-updates the count of owned items.
 */
export default function BuyMenuModal({
  visible,
  towerType,
  currencyId,
  onClose,
  onBuySuccess,
}: Props) {
  // State for list of furniture items
  const [furnitures, setFurnitures] = useState<any[]>([]);
  // Loading indicator while fetching data
  const [loading, setLoading] = useState(true);
  // Map of item ID → owned count
  const [counts, setCounts] = useState<Record<string, number>>({});
  // Trigger to re-render CurrencyDisplay when buying succeeds
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  /**
   * Load furniture menu and current inventory counts
   * whenever the modal becomes visible.
   */
  useEffect(() => {
    if (!visible) return;
    setLoading(true);

    (async () => {
      try {
        // Fetch available furniture items
        const data = await getFurnitureBuyMenu(towerType);
        setFurnitures(data);

        // Fetch current counts for those items
        const ids = data.map(item => item.id);
        const cnt = await getInventoryCounts(ids);
        setCounts(cnt);
      } catch (e: any) {
        Alert.alert('Error', e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [visible, towerType]);

  /**
   * Handle purchase of a single item:
   * 1. Optimistically increment the count with animation.
   * 2. Check if the user has enough currency.
   * 3. If enough, call API to add to inventory.
   * 4. On success, trigger currency bounce and notify parent.
   * 5. On error or insufficient funds, roll back the count.
   */
  const buyItem = async (item: any) => {
    // Animate list count change
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCounts(prev => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }));

    // Verify currency
    const ok = await checkCurrency(item.price, item.type);
    if (!ok) {
      Alert.alert('Not enough funds', 'You do not have enough currency.');
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      // Roll back count
      setCounts(prev => ({
        ...prev,
        [item.id]: Math.max((prev[item.id] || 1) - 1, 0),
      }));
      return;
    }

    try {
      // Commit purchase
      await putItemInventory(item.id);
      // Notify CurrencyDisplay to animate
      setRefreshTrigger(t => t + 1);
      // Notify parent to refresh inventory data
      onBuySuccess();
    } catch (e: any) {
      Alert.alert('Error', e.message);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      // Roll back count if API fails
      setCounts(prev => ({
        ...prev,
        [item.id]: Math.max((prev[item.id] || 1) - 1, 0),
      }));
    }
  };

  /**
   * Render function for each furniture tile in the grid.
   * Wraps FurnitureTile component, passing down count and buy handler.
   */
  const renderTile = ({ item }: { item: any }) => (
    <FurnitureTile
      item={item}
      count={counts[item.id] ?? 0}
      onBuy={() => buyItem(item)}
    />
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          {/* Modal title */}
          <Text style={styles.title}>Buy Furniture</Text>

          {/* Display current currency and trigger bounce on refreshTrigger */}
          <CurrencyDisplay
            currencyId={currencyId}
            refreshTrigger={refreshTrigger}
          />

          {/* Loading indicator or the grid of items */}
          {loading ? (
            <ActivityIndicator size="large" style={{ marginTop: 16 }} />
          ) : (
            <FlatList
              data={furnitures}
              keyExtractor={f => f.id}
              numColumns={2}
              contentContainerStyle={styles.list}
              renderItem={renderTile}
            />
          )}

          {/* Close button */}
          <Button onPress={onClose} style={styles.closeBtn}>
            Close
          </Button>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Individual tile component showing one furniture item,
 * its image (or placeholder), name, price, owned count, and a buy button.
 * Animates the count text on change.
 */
function FurnitureTile({
  item,
  count,
  onBuy,
}: {
  item: any;
  count: number;
  onBuy: () => void;
}) {
  // Animated scale for count bounce
  const scale = useRef(new Animated.Value(1)).current;
  // Keep previous count to detect changes
  const prevCount = useRef(count);

  // Trigger bounce animation if count changes
  useEffect(() => {
    if (count !== prevCount.current) {
      Animated.sequence([
        Animated.spring(scale, { toValue: 1.3, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
      ]).start();
      prevCount.current = count;
    }
  }, [count, scale]);

  // Determine image source from asset map, or fallback placeholder
  const imgSrc = assetMap[item.asset_key];

  return (
    <View style={styles.tile}>
      {imgSrc ? (
        <Image source={imgSrc} style={styles.tileImage} />
      ) : (
        <View style={[styles.tileImage, styles.noImage]}>
          <Text>?</Text>
        </View>
      )}
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemPrice}>Price: {item.price}</Text>
      <Animated.Text style={[styles.itemCount, { transform: [{ scale }] }]}>
        Owned: {count}
      </Animated.Text>
      <Button mode="contained" onPress={onBuy} compact>
        Buy
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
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
