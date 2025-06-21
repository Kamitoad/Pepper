// src/components/EditEntryModal.tsx
import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
} from 'react-native';
import DatePickerField from './FormElements/DatePickerField';
import ConfirmButton from './FormElements/ConfirmButton';
import SecondaryButton from './SecondaryButton';

interface Props {
  visible: boolean;
  initialDate: Date;
  onSave: (newDate: Date) => void;
  onCancel: () => void;
}

export default function EditEntryModal({
  visible,
  initialDate,
  onSave,
  onCancel,
}: Readonly<Props>) {
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);

  // update internal state when initialDate changes
  useEffect(() => {
    setSelectedDate(initialDate);
  }, [initialDate]);

  return (
    <Modal transparent animationType="slide" visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <Text style={styles.title}>Edit Date & Time</Text>
          <DatePickerField
            weekplanner={true}
            initialDate={selectedDate}
            onChange={d => {
              if (d) setSelectedDate(d);
            }}
          />
          <View style={styles.buttonRow}>
            <SecondaryButton title="Cancel" onPress={onCancel} />
            <ConfirmButton onPress={() => onSave(selectedDate)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
});
