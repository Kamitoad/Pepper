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
import { WallAssetMap } from '../../models/WallAssetMap'; // maps a wall_key to a local image asset
import CurrencyDisplay from '../CurrencyDisplay';
import { Icon } from 'react-native-paper';

// Base price added to each wallpaper’s individual template price
const BASE_FLOOR_PRICE = 1000;
// Currency icons for different tower types
const NutritionIcon = require('../../../src/assets/icons/nutrition.png');
const RegularIcon = require('../../../src/assets/icons/regular.png');

/**
 * Props for the WallpaperPicker component:
 * @property visible - whether the modal is currently shown
 * @property towerType - string identifier for the tower (controls template fetch)
 * @property currencyId - ID of the currency to display and use for pricing
 * @property onSelect - callback that receives the chosen wallKey when user selects a wallpaper
 * @property onCancel - callback fired when the user cancels/closes the picker
 */
interface Props {
  visible: boolean;
  towerType: string;
  currencyId: number;
  onSelect: (wallKey: string) => void;
  onCancel: () => void;
}

/**
 * WallpaperPicker displays a slide-up modal allowing the user
 * to purchase and select a wallpaper template for a new floor.
 * It shows a list of available templates, their previews, and computed prices,
 * along with the user’s current currency balance.
 */
export default function WallpaperPicker({
  visible,
  towerType,
  currencyId,
  onSelect,
  onCancel,
}: Props) {
  // Use custom hook to fetch wallpaper templates for this tower type
  const { templates, loading, error } = useWallpaperTemplates(towerType);
  // Determine which icon to show for the currency based on towerType
  const currencyIcon =
    towerType === 'nutritionTower' ? NutritionIcon : RegularIcon;

  return (
    <Modal visible={visible} transparent animationType="slide">
      {/* Semi-transparent backdrop behind the modal */}
      <View style={styles.backdrop}>
        {/* White container card for the picker */}
        <View style={styles.container}>
          {/* Modal title */}
          <Text style={styles.title}>Neue Etage bauen</Text>

          {/* Display the user’s current currency balance */}
          <CurrencyDisplay currencyId={currencyId} />

          {/* Show a spinner while templates are loading */}
          {loading && <ActivityIndicator style={{ marginTop: 16 }} />}

          {/* Display an error message if fetch failed */}
          {error && <Text style={styles.error}>{error}</Text>}

          {/* Once loaded, render a two-column list of wallpaper options */}
          {!loading && !error && (
            <FlatList
              data={templates}
              keyExtractor={item => item.asset_key}
              numColumns={2}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                // Resolve the preview image source for this template
                const source = WallAssetMap[item.asset_key];
                // Compute the total price for this template
                const totalPrice = BASE_FLOOR_PRICE + item.price;
                return (
                  <TouchableOpacity
                    style={styles.item}
                    onPress={() => onSelect(item.asset_key)}
                  >
                    {/* Render preview image if available, fallback text otherwise */}
                    {source ? (
                      <Image source={source} style={styles.image} />
                    ) : (
                      <Text>No preview</Text>
                    )}

                    {/* Template name */}
                    <Text style={styles.label}>{item.name}</Text>

                    {/* Price row with icon and price text */}
                    <View style={styles.priceRow}>
                      <Image
                        source={currencyIcon}
                        style={styles.currencyIcon}
                      />
                      <Text style={styles.price}>{totalPrice}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}

          {/* Cancel button to close the modal without selecting */}
          <TouchableOpacity style={styles.cancel} onPress={onCancel}>
            <Icon source="check" size={40} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Stylesheet for WallpaperPicker components
 */
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)', // dark overlay
    justifyContent: 'center',
    padding: 16,
  },
  container: {
    backgroundColor: '#ecdfd8',
    borderRadius: 24,
    borderWidth: 5,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    padding: 12,
    maxHeight: '80%', // prevent overflow on short screens
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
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
    width: 160,
    height: 160,
    resizeMode: 'cover',
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#111c2d',
    borderStyle: 'solid',
  },
  label: {
    fontSize: 16,
    marginTop: 4,
    fontWeight: 'bold',
    textAlign: 'center',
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
  price: {
    fontWeight: '600',
    color: '#333',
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
