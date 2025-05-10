import React from 'react';
import {StyleSheet, Text, View, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Icon} from "react-native-paper";

type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

interface Props {
  value: RepeatType;
  onChange: (value: RepeatType) => void;
  label?: string;
}

const repeatLabels: Record<RepeatType, string> = {
  none: 'Keine',
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
};

export default function RepeatPickerField(
  {
    value,
    onChange,
    label = 'Wiederholung',
  }: Props) {
  return (
    <View style={styles.wrapper}>
      <Icon source="repeat" size={24} />
      <Text style={styles.label}>
        {label}: {repeatLabels[value]}
      </Text>

      <Picker
        selectedValue={value}
        onValueChange={(itemValue) => onChange(itemValue as RepeatType)}
        style={styles.pickerOverlay}
        dropdownIconColor="transparent"
      >
        <Picker.Item label="Keine" value="none"/>
        <Picker.Item label="Täglich" value="daily"/>
        <Picker.Item label="Wöchentlich" value="weekly"/>
        <Picker.Item label="Monatlich" value="monthly"/>
      </Picker>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderRadius: 16,
    backgroundColor: '#ecdfd8',
    padding: 12,
    marginBottom: 16,
  },
  label: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    zIndex: 1,
  },
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
    zIndex: 2,
  },
});