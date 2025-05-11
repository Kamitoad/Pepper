import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Button,
  Alert,
  Switch,
  Platform,
  ScrollView,
} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import {Picker} from '@react-native-picker/picker';
import * as Notifications from 'expo-notifications';
import {useAuth} from '../../../src/services/Auth';
import {createHabit} from '../../../src/services/Todos';
import * as NotificationsService from '../../../src/services/notifications';
import {useRouter} from 'expo-router';
import {textStyles} from "../../../src/styles/fontStyles";
import CustomImageBackground from "../../../src/components/CustomImageBackground";
import OptionPickerButtonGroup from "../../../src/components/FormElements/OptionPickerButtonGroup";
import CustomInputfield from "../../../src/components/FormElements/CustomInputfield";
import CustomSwitchRow from "../../../src/components/FormElements/CustomSwitchRow";
import DurationPickerField from "../../../src/components/FormElements/DurationPickerField";
import RepeatPickerField from "../../../src/components/FormElements/RepeatPickerField";
import DatePickerField from "../../../src/components/FormElements/DatePickerField";
import ConfirmButton from "../../../src/components/FormElements/ConfirmButton";
import TabSwitch from "../../../src/components/FormElements/TabSwitch";
import BackButton from "../../../src/components/Navigation/BackButton";

export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

type Priority = 'easy' | 'medium' | 'hard';

/*
function DateTimePicker(props: {
  value: any,
  mode: "date" | "time",
  display: string,
  is24Hour: boolean,
  onChange: (event, selected) => void
}) {
  return null;
}
*/

export default function habitCreate() {
  const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('habit');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [repeatType, setRepeatType] = useState<RepeatType>('none');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [isPlanableByAI, setIsPlanableByAI] = useState(false);
  const router = useRouter();
  const {session} = useAuth();


  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);

  const priorityOptions = [
    { label: 'niedrig', value: 'easy' },
    { label: 'mittel', value: 'medium' },
    { label: 'hoch', value: 'hard' },
  ] as const;

  /* ───────── Helpers ───────── */
  const openDatePicker = () => {
    setPickerMode('date');
    setShowDatePicker(true);
  };

  const scheduleHabitNotifications = async (
    habitTitle: string,
    type: RepeatType,
    date: Date | null,
  ) => {
    const permissionGranted = await NotificationsService.requestPermissions();
    if (!permissionGranted) return;

    let trigger: Notifications.NotificationTriggerInput | undefined;

    switch (type) {
      case 'none': {
        if (!date) return;
        trigger = {type: 'date', date};
        break;
      }
      case 'daily': {
        const d = date ?? new Date();
        trigger = {hour: d.getHours(), minute: d.getMinutes(), repeats: true};
        break;
      }
      case 'weekly': {
        const w = date ?? new Date();
        const weekday = ((w.getDay() + 6) % 7) + 1; // 1‑7 (Mo–So)
        trigger = {weekday, hour: w.getHours(), minute: w.getMinutes(), repeats: true} as any;
        break;
      }
      case 'monthly': {
        trigger = {seconds: 30 * 24 * 60 * 60, repeats: true};
        break;
      }
    }

    if (!trigger) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📌 Gewohnheit fällig',
        body: habitTitle,
        data: {repeatType: type},
      },
      trigger,
    });
  };

  /* ───────── Save action ───────── */


  const handleCreateHabit = async () => {
    if (!title) {
      Alert.alert('Fehler', 'Bitte fülle alle Pflichtfelder aus.');
      return;
    }

    try {
      await createHabit({
        title,
        description,
        type: 'habit',
        priority,
        isDone: false,
        isPlanableByAI,
        profileId: session?.user.id ?? '',
        repeatType: repeatType,
        dueDate: dueDate ? dueDate.toISOString() : undefined,
      });
      await scheduleHabitNotifications(title, repeatType, dueDate);

      Alert.alert('Erfolg', 'Habit wurde gespeichert!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert('Fehler beim Speichern.');
    }
  };

  /* ───────── UI ───────── */
  return (
    <CustomImageBackground imageUrl="bgLong" darken>
      <BackButton/>
      <ScrollView contentContainerStyle={habitCreateStyles.scrollContainer}>

      <View style={habitCreateStyles.container}>

        <Text variant="headlineLarge" style={textStyles.title}>Habit</Text>
        <Text variant="headlineLarge" style={textStyles.subtitle}>erstellen</Text>

        <TabSwitch active={activeTab} onChange={setActiveTab}/>

        <CustomInputfield
          placeholder="Titel"
          value={title}
          onChangeText={setTitle}
        />

        <CustomInputfield
          placeholder="Beschreibung"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          style={{minHeight: 100, textAlignVertical: 'top'}}
        />


        <CustomSwitchRow
          label="Von KI planen lassen"
          value={isPlanableByAI}
          onToggle={setIsPlanableByAI}
        />

        <Text style={habitCreateStyles.label}>Priorität:</Text>
        <OptionPickerButtonGroup
          options={priorityOptions.map(o => o.label)}
          selected={priorityOptions.find(o => o.value === priority)?.label}
          onSelect={(label) => {
            const selected = priorityOptions.find(o => o.label === label);
            if (selected) setPriority(selected.value);
          }}
        />

        <DurationPickerField
          initialHours={hours}
          initialMinutes={minutes}
          onChange={(h, m) => {
            setHours(h);
            setMinutes(m);
          }}
        />

        <DatePickerField
          initialDate={dueDate}
          onChange={setDueDate}
        />

        <RepeatPickerField value={repeatType} onChange={setRepeatType}/>

        {showDatePicker && (
          <DateTimePicker
            value={dueDate ?? new Date()}
            mode={pickerMode}
            display="default"
            is24Hour
            onChange={(event, selected) => {
              if (event.type === 'dismissed') {
                setShowDatePicker(false);
                setPickerMode('date');
                return;
              }
              if (!selected) return;

              if (pickerMode === 'date') {
                const newDate = new Date(
                  selected.getFullYear(),
                  selected.getMonth(),
                  selected.getDate(),
                  (dueDate ?? selected).getHours(),
                  (dueDate ?? selected).getMinutes(),
                );
                setDueDate(newDate);
                setPickerMode('time');
              } else {
                const final = new Date(
                  (dueDate ?? selected).getFullYear(),
                  (dueDate ?? selected).getMonth(),
                  (dueDate ?? selected).getDate(),
                  selected.getHours(),
                  selected.getMinutes(),
                );
                setDueDate(final);
                setShowDatePicker(false);
                setPickerMode('date');
              }
            }}
          />
        )}

        <ConfirmButton onPress={handleCreateHabit}/>
      </View>
      </ScrollView>
    </CustomImageBackground>
  );
}

const habitCreateStyles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 32,
  },
  text: {
    fontSize: 24,
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  picker: {
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  scrollContainer: {
    paddingBottom: 50,
  },
});
