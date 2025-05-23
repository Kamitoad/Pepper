import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ActivityIndicator,
} from 'react-native';
import { textStyles } from '../styles/fontStyles';
import { getCurrency } from '../services/currency';

interface NumberFieldProps {
  currencyId: number;
  color?: string;
  paddingX?: number;
  style?: StyleProp<ViewStyle>;
}

export default function NumberField({
  currencyId = 1,
  paddingX = 12,
  style,
}: NumberFieldProps) {
  const [amount, setAmount] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    getCurrency(currencyId).then(value => {
      if (mounted) setAmount(value);
    });
    return () => {
      mounted = false;
    };
  }, [currencyId]);

  if (amount === null) {
    return (
      <View style={[styles.field, style]}>
        <ActivityIndicator color="#111c2d" />
      </View>
    );
  }

  return (
    <View style={[styles.field, style]}>
      <Text style={[textStyles.secondaryButtonFont, styles.text]}>₿</Text>
      <Text
        style={[textStyles.secondaryButtonFont, styles.text, styles.number]}
      >
        {amount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignSelf: 'flex-start',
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
