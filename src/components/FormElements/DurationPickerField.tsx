import React, { useState } from 'react';
import {
  Platform,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Icon } from 'react-native-paper';

interface Props {
  label?: string;
  initialHours?: number;
  initialMinutes?: number;
  onChange: (hours: number, minutes: number) => void;
}

export default function DurationPickerField({
  label = 'Dauer',
  initialHours = 0,
  initialMinutes = 0,
  onChange,
}: Readonly<Props>) {
  const [pickerVisible, setPickerVisible] = useState(false);

  const [time, setTime] = useState(
    new Date(0, 0, 0, initialHours, initialMinutes),
  );

  const handleChange = (_event: any, selectedDate?: Date) => {
    setPickerVisible(false);
    if (selectedDate) {
      setTime(selectedDate);
      onChange(selectedDate.getHours(), selectedDate.getMinutes());
    }
  };

  return (
    <>
      <TouchableOpacity
        style={styles.wrapper}
        onPress={() => setPickerVisible(true)}
      >
        <Icon source="timer-outline" size={24} />
        <Text style={styles.label}>
          {label}: {String(time.getHours()).padStart(2, '0')}:
          {String(time.getMinutes()).padStart(2, '0')}
        </Text>
      </TouchableOpacity>

      {pickerVisible && (
        <DateTimePicker
          value={time}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      )}
    </>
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
  },
});
