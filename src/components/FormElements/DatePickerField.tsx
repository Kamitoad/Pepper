// src/components/FormElements/DatePickerField.tsx
import React, { useState, useEffect } from 'react';
import {
  Platform,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Icon } from 'react-native-paper';

interface Props {
  label?: string;
  initialDate?: Date | null;
  onChange: (selected: Date | null) => void;
  weekplanner?: boolean;
}

export default function DatePickerField({
  label = 'Fällig',
  initialDate = null,
  onChange,
  weekplanner = false,
}: Readonly<Props>) {
  // whether to show date or time picker
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // hold intermediate date before applying time
  const [tempDate, setTempDate] = useState<Date>(initialDate ?? new Date());

  // the chosen final date
  const [date, setDate] = useState<Date | null>(initialDate);

  const maxDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // update state when initialDate prop changes
  useEffect(() => {
    setDate(initialDate);
    setTempDate(initialDate ?? new Date());
  }, [initialDate]);

  const displayLabel = `${label}${
    date
      ? `: ${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : ': Kein Datum ausgewählt'
  }`;

  // open the date-picker first
  const openPicker = () => {
    setShowDatePicker(true);
    setShowTimePicker(false);
  };

  const clearDate = () => {
    setDate(null);
    onChange(null);
  };

  // handle selection from date dialog
  const onDateSelected = (_event: any, selected?: Date) => {
    setShowDatePicker(false);

    if (!selected) return;

    // store the picked date, then open time dialog
    setTempDate(selected);
    setShowTimePicker(true);
  };

  // handle selection from time dialog
  const onTimeSelected = (_event: any, selected?: Date) => {
    setShowTimePicker(false);

    if (!selected) return;

    const final = new Date(tempDate);
    final.setHours(selected.getHours());
    final.setMinutes(selected.getMinutes());

    // validate same-day times
    if (
      Platform.OS === 'android' &&
      tempDate.toDateString() === new Date().toDateString()
    ) {
      const now = new Date();
      if (
        final.getHours() < now.getHours() ||
        (final.getHours() === now.getHours() &&
          final.getMinutes() < now.getMinutes())
      ) {
        Alert.alert(
          'Ungültige Zeit',
          'Bitte wähle eine Uhrzeit in der Zukunft.',
        );
        return;
      }
    }

    setDate(final);
    onChange(final);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.wrapper}
        onPress={openPicker}
        activeOpacity={0.6}
      >
        <Icon source="calendar-month" size={24} />
        <Text style={styles.label}>{displayLabel}</Text>
        {date && !weekplanner &&  (
          <TouchableOpacity onPress={clearDate} style={styles.clearIcon}>
            <Icon source="close" size={20} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={new Date()}
          maximumDate={weekplanner ? maxDate : undefined}
          onChange={onDateSelected}
        />
      )}

      {showTimePicker && (
        <DateTimePicker
          value={tempDate}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onTimeSelected}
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
