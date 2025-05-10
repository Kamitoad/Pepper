import React, {useState} from 'react';
import {
  Platform,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {Icon} from "react-native-paper";

interface Props {
  label?: string;
  initialDate?: Date;
  onChange: (selected: Date) => void;
}

export default function DatePickerField(
  {
    label = 'Fälligkeitsdatum',
    initialDate = new Date(),
    onChange,
  }: Readonly<Props>) {
  const [pickerVisible, setPickerVisible] = useState(false);
  const [date, setDate] = useState(initialDate);

  const handleChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') setPickerVisible(false);
    if (selectedDate) {
      setDate(selectedDate);
      onChange(selectedDate);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={styles.wrapper}
        onPress={() => setPickerVisible(true)}
      >
        <Icon source="calendar-month" size={24} />
        <Text style={styles.label}>
          {label}: {date.toLocaleDateString()}
        </Text>
      </TouchableOpacity>

      {pickerVisible && (
        <DateTimePicker
          value={date}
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
  },
  label: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
  },
});
