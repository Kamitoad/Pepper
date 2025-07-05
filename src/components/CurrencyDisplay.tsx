// src/components/CurrencyDisplay.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Animated,
  Image,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { textStyles } from '../styles/fontStyles';
import { getCurrency } from '../services/currency';

interface CurrencyDisplayProps {
  currencyId: number;
  refreshTrigger?: number;
  style?: StyleProp<ViewStyle>;
  popupOffset?: number;
}

export default function CurrencyDisplay({
  currencyId = 1,
  refreshTrigger = 0,
  style,
  popupOffset = 0,
}: CurrencyDisplayProps) {
  // state for the current displayed amount
  const [amount, setAmount] = useState<number | null>(null);
  // state for the delta to show in the popup
  const [delta, setDelta] = useState<number>(0);

  // Animated values for the badge bounce and popup motion
  const scale = useRef(new Animated.Value(1)).current;
  const popupY = useRef(new Animated.Value(0)).current;
  const popupOpacity = useRef(new Animated.Value(0)).current;

  // Load initial currency amount when component mounts or currencyId changes
  useEffect(() => {
    let mounted = true;
    getCurrency(currencyId).then(value => {
      if (mounted) setAmount(value);
    });
    return () => {
      mounted = false;
    };
  }, [currencyId]);

  // Refetch currency amount whenever this screen regains focus
  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      getCurrency(currencyId).then(value => {
        if (mounted) setAmount(value);
      });
      return () => {
        mounted = false;
      };
    }, [currencyId]),
  );

  // Respond to refreshTrigger: fetch new amount, calculate delta, animate
  useEffect(() => {
    if (refreshTrigger > 0 && amount !== null) {
      let mounted = true;
      const oldAmount = amount;

      getCurrency(currencyId).then(newAmount => {
        if (!mounted) return;
        const diff = newAmount - oldAmount;
        setDelta(diff);
        setAmount(newAmount);

        // bounce animation for the badge
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.3, useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
        ]).start();

        // show popup only if diff is positive
        if (diff > 0) {
          // reset popup animated values
          popupY.setValue(0);
          popupOpacity.setValue(1);
        }
      });

      return () => {
        mounted = false;
      };
    }
  }, [refreshTrigger, currencyId]);

  // When delta > 0, hide popup after a delay (e.g. 2000ms)
  useEffect(() => {
    if (delta > 0) {
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(popupY, {
            toValue: -30,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(popupOpacity, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setDelta(0);
        });
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [delta]);

  // until the initial load has completed, render nothing
  if (amount === null) {
    return null;
  }

  // determine symbol and prefix based on currencyId
  const showBitcoin = currencyId === 1;
  const prefix = currencyId === 2 ? 'N:' : currencyId === 3 ? 'M:' : '';

  return (
    <View style={[styles.container, style]}>
      {/* "+X" popup positioned above the badge */}
      {delta > 0 && (
        <Animated.View
          style={[
            styles.popup,
            {
              transform: [{ translateY: popupY }, { translateY: popupOffset }],
              opacity: popupOpacity,
            },
          ]}
        >
          {/* always display full delta without wrapping or clipping */}
          <Text style={styles.popupText}>+{delta}</Text>
        </Animated.View>
      )}

      {/* currency badge with bounce animation */}
      <Animated.View style={[styles.field, { transform: [{ scale }] }]}>
        {showBitcoin && (
          <Image
            source={require('../assets/icons/regular_sharp.png')}
            style={{ width: 35, height: 35, padding: 6 }}
          />
        )}
        {!showBitcoin && (
          <Image
            source={require('../assets/icons/nutrition_sharp.png')}
            style={{ width: 30, height: 40, padding: 6 }}
          />
        )}
        <Text
          style={[textStyles.secondaryButtonFont, styles.text, styles.number]}
        >
          {amount}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // container is relative so popup is positioned in relation to the badge
  container: {
    position: 'relative',
    alignItems: 'center',
  },
  // popup sits just above the badge (bottom: 100%), centered horizontally
  popup: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 1, // shift popup further down
    alignSelf: 'center', // center horizontally
    marginLeft: 30, // shift popup to the right
  },
  popupText: {
    fontSize: 18,
    color: '#b58763',
    fontWeight: 'bold',
    flexWrap: 'nowrap',
    overflow: 'visible',
  },
  // horizontal row for the currency symbol and amount
  field: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    color: '#111c2d',
    fontSize: 20,
  },
  number: {
    marginLeft: 6,
  },
});
