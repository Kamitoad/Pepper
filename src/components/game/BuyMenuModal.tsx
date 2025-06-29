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
  TouchableOpacity,
} from 'react-native';
import { Button, Icon } from 'react-native-paper';
import {
  getFurnitureBuyMenu,
  getInventoryCounts,
  putItemInventory,
  checkCurrency,
} from '../../services/furniture';
import CurrencyDisplay from '../CurrencyDisplay';
import { assetMap } from '../../models/AssetMap';
import ErrorModal from '../ErrorModal';

const NutritionIcon = require('../../../src/assets/icons/nutrition.png');
const RegularIcon = require('../../../src/assets/icons/regular.png');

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
let currentTower;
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
  const [errorVisible, setErrorVisible] = useState(false);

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
        setTimeout(() => {
          currentTower = towerType;
        }, 1000);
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
      setErrorVisible(true);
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
          <Text style={styles.title}>Möbel kaufen</Text>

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
          <ErrorModal
            visible={errorVisible}
            onClose={() => setErrorVisible(false)}
            message="Du hast leider nicht genügend Geld für das Möbelstück"
            title="Nicht genug Geld"
          />

          {/* Close button */}
          <TouchableOpacity style={styles.cancel} onPress={onClose}>
            <Icon source="check" size={40} />
          </TouchableOpacity>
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
  const [showBuyButton, setShowBuyButton] = useState(false);

  const currencyIcon =
    currentTower === 'nutritionTower' ? NutritionIcon : RegularIcon;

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
    <TouchableOpacity
      onPress={() => setShowBuyButton(!showBuyButton)}
      style={styles.tile}
    >
      {imgSrc ? (
        <Image
          source={imgSrc}
          style={showBuyButton ? styles.tileImageExtend : styles.tileImage}
        />
      ) : (
        <View
          style={[
            showBuyButton ? styles.tileImageExtend : styles.tileImage,
            styles.noImage,
          ]}
        >
          <Text>?</Text>
        </View>
      )}
      {showBuyButton ? (
        <>
          <TouchableOpacity
            style={styles.buyButtonArea}
            onPress={() => console.log('buy')}
          >
            <Button
              mode="contained"
              onPress={onBuy}
              style={styles.buyButton}
              labelStyle={{
                fontSize: 18,
              }}
            >
              Buy
            </Button>
          </TouchableOpacity>
        </>
      ) : null}
      <Text style={styles.itemName}>{item.name}</Text>
      <View style={styles.priceRow}>
        <Image source={currencyIcon} style={styles.currencyIcon} />
        <Text style={styles.itemPrice}>{item.price}</Text>
      </View>
      <Animated.Text style={[styles.itemCount, { transform: [{ scale }] }]}>
        Bestand: {count}
      </Animated.Text>
    </TouchableOpacity>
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
    backgroundColor: '#ecdfd8',
    borderRadius: 20,
    borderStyle: 'solid',
    borderWidth: 5,
    borderColor: '#111c2d',
    padding: 16,
    maxHeight: '80%',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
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
  },
  buyButton: {
    backgroundColor: 'transparent',
  },
  tileImage: {
    width: 120,
    height: 120,
    resizeMode: 'contain',
    borderRadius: 20,
    padding: 16,
    borderStyle: 'solid',
    borderWidth: 4,
    borderColor: '#111c2d',
    backgroundColor: '#d4b8a8',
  },
  tileImageExtend: {
    width: 120,
    height: 120,
    resizeMode: 'contain',
    borderRadius: 20,
    borderBottomRightRadius: 0,
    borderBottomLeftRadius: 0,
    padding: 16,
    borderStyle: 'solid',
    borderWidth: 4,
    borderColor: '#111c2d',
    backgroundColor: '#d4b8a8',
  },
  buyButtonArea: {
    width: 160,
    backgroundColor: '#617782',
    borderRadius: 20,
    borderTopRightRadius: 0,
    borderTopLeftRadius: 0,
    borderWidth: 4,
    borderTopWidth: 0,
    borderColor: '#111c2d',
    borderStyle: 'solid',
  },
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  currencyIcon: {
    width: 24,
    height: 24,
    marginRight: 4,
  },
  itemCount: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  cancel: {
    backgroundColor: '#b58763',
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    padding: 3,
    marginTop: 12,
    alignSelf: 'center',
  },
});
