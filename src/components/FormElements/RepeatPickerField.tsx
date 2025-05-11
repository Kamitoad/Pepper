import React, {useState} from 'react';
import {StyleSheet, Text, View, Platform, TouchableOpacity} from 'react-native';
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

  const [repeatType, setRepeatType] = useState<RepeatType>('none');

  const setRepeatNone = () => {
    onChange('none');
  };

  return (
    <TouchableOpacity
      style={styles.wrapper}
      activeOpacity={0.6}
    >
      <Icon source="repeat" size={24} />
      <Text style={styles.label}>
        {label}{value !== 'none' ? `: ${repeatLabels[value]}` : ''}
      </Text>

      {value !== 'none' && (
        <TouchableOpacity onPress={setRepeatNone} style={styles.clearIcon}>
          <Icon source="close" size={20} />
        </TouchableOpacity>
      )}

      <Picker
        selectedValue={value}
        onValueChange={(itemValue) => onChange(itemValue as RepeatType)}
        style={styles.pickerOverlay}
        dropdownIconColor="transparent"
      >
        <Picker.Item label="Keine" value="none" />
        <Picker.Item label="Täglich" value="daily" />
        <Picker.Item label="Wöchentlich" value="weekly" />
        <Picker.Item label="Monatlich" value="monthly" />
      </Picker>
    </TouchableOpacity>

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
    position: 'relative', // ← wichtig für absolut platziertes ❌
  },
  label: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    flex: 1,
  },
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
    pointerEvents: 'none',
    zIndex: 1,
  },
  clearIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});