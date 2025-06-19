import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip, ActivityIndicator, Text } from 'react-native-paper';
import { useFocusEffect } from 'expo-router';
import { getAllCurrency } from '../services/currency';

/**
 * Fetches all currency amounts for the authenticated user,
 * sorted by their currency ID, and displays them using styled Chips.
 */
const CurrencyDisplayAll: React.FC = () => {
  const [currencyAmounts, setCurrencyAmounts] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load currency amounts on mount and whenever this screen regains focus
  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      setIsLoading(true);
      getAllCurrency()
        .then(amounts => {
          if (mounted) {
            setCurrencyAmounts(amounts);
            setError(null);
          }
        })
        .catch(err => {
          if (mounted) setError((err as Error).message);
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
      return () => {
        mounted = false;
      };
    }, []),
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator animating />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text>Error: {error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {currencyAmounts.map((amount, idx) => {
        // Determine prefix based on currency ID (sorted by ID ascending)
        let prefix = '';
        switch (idx + 1) {
          case 1:
            prefix = 'T:';
            break;
          case 2:
            prefix = 'N:';
            break;
          case 3:
            prefix = 'M:';
            break;
          default:
            prefix = '';
        }

        return (
          <Chip key={idx} style={styles.chip} textStyle={styles.chipText}>
            {prefix} {amount}
          </Chip>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  // container wraps chips in rows with padding consistent with app theme
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  // each chip matches app colors, with bold serif text and rounded border
  chip: {
    backgroundColor: '#d4b8a8',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    color: '#111c2d',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // centered view for loaders and errors
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default CurrencyDisplayAll;
