import React, { useState, useEffect } from 'react';
import {
  Platform,
  Text,
  TouchableOpacity,
  StyleSheet,
  View,
  Alert,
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
  const [mode, setMode] = useState<'date' | 'time'>('date');
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [date, setDate] = useState<Date | null>(initialDate);

  const isDueDateLabel = label === 'Fälligkeitsdatum';
  const displayLabel = isDueDateLabel
    ? date
      ? 'Fällig'
      : 'Fälligkeitsdatum'
    : label;

  useEffect(() => {
    setDate(initialDate);
  }, [initialDate]);

  const openDateSelection = () => {
    setMode('date');
    setPickerVisible(true);
  };

  const handleChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android' && _event.type === 'dismissed') {
      setPickerVisible(false); // Nur schließen
      return;
    }

    if (!selectedDate) {
      setPickerVisible(false);
      return;
    }

    if (mode === 'date') {
      const updatedDate = new Date(selectedDate);
      setTempDate(updatedDate);
      setMode('time');
      if (Platform.OS === 'android') setPickerVisible(true);
    } else {
      if (mode === 'time') {
        const now = new Date();
        console.log(now);
        const isSameDay = tempDate.toDateString() === now.toDateString();

        const selectedHour = selectedDate.getHours();
        const selectedMinute = selectedDate.getMinutes();

        if (
          isSameDay &&
          (selectedHour < now.getHours() ||
            (selectedHour === now.getHours() &&
              selectedMinute < now.getMinutes()))
        ) {
          Alert.alert(
            'Ungültige Zeit',
            'Bitte wähle eine Uhrzeit in der Zukunft.',
          );
          return;
        }
      }

      const finalDate = new Date(tempDate);
      finalDate.setHours(selectedDate.getHours());
      finalDate.setMinutes(selectedDate.getMinutes());
      setDate(finalDate);
      onChange(finalDate);
      setPickerVisible(false);
    }
  };

  const clearDate = () => {
    setDate(null);
    onChange(null);
  };

  const showDatePicker = () => {
    setMode('date');
    setTempDate(date ?? new Date());
    setPickerVisible(true);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.wrapper}
        onPress={() => {
          setMode('date');
          setPickerVisible(true);
        }}
        activeOpacity={0.6}
      >
        <Icon source="calendar-month" size={24} />
        <Text style={styles.label}>
          {displayLabel}
          {date
            ? `: ${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : ': Keins'}
        </Text>

        {date && (
          <TouchableOpacity onPress={clearDate} style={styles.clearIcon}>
            <Icon source="close" size={20} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {pickerVisible && (
        <DateTimePicker
          value={tempDate}
          minimumDate={new Date()}
          mode={mode}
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
