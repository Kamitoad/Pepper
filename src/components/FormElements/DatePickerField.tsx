import React, { useState, useEffect } from 'react';
import {
  Platform,
  Text,
  TouchableOpacity,
  StyleSheet,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { IconButton, Icon } from 'react-native-paper';

interface Props {
  label?: string;
  initialDate?: Date | null;
  onChange: (selected: Date | null) => void;
}

export default function DatePickerField({
  label = 'Fälligkeitsdatum',
  initialDate = null,
  onChange,
}: Readonly<Props>) {
  const [pickerVisible, setPickerVisible] = useState(false);
  const [date, setDate] = useState<Date | null>(initialDate);

  useEffect(() => {
    setDate(initialDate);
  }, [initialDate]);

  const handleChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') setPickerVisible(false);
    if (selectedDate) {
      setDate(selectedDate);
      onChange(selectedDate);
    }
  };

  const clearDate = () => {
    setDate(null);
    onChange(null);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.wrapper}
        onPress={() => setPickerVisible(true)}
        activeOpacity={0.6}
      >
        <Icon source="calendar-month" size={24} />
        <Text style={styles.label}>
          {label}
          {date ? `: ${date.toLocaleDateString()}` : ': Keins'}
        </Text>

        {date && (
          <TouchableOpacity onPress={clearDate} style={styles.clearIcon}>
            <Icon source="close" size={20} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {pickerVisible && (
        <DateTimePicker
          value={date ?? new Date()}
          mode="date"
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
    position: 'relative',
  },
  fieldArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  label: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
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
