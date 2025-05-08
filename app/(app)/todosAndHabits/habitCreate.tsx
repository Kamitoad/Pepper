// src/screens/HabitCreate.tsx
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Button,
    Alert,
    Switch,
    Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../../../src/services/Auth';
import { createHabit } from '../../../src/services/Todos';
import * as NotificationsService from '../../../src/services/notifications';
import { useRouter } from 'expo-router';


export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

type Priority = 'easy' | 'medium' | 'hard';

export default function HabitCreate() {
    const { session } = useAuth();
    const router = useRouter();

    /* ───────── State ───────── */
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<Priority>('easy');
    const [repeatType, setRepeatType] = useState<RepeatType>('none');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
    const [isPlanableByAI, setIsPlanableByAI] = useState(false);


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
                trigger = { type: 'date', date };
                break;
            }
            case 'daily': {
                const d = date ?? new Date();
                trigger = { hour: d.getHours(), minute: d.getMinutes(), repeats: true };
                break;
            }
            case 'weekly': {
                const w = date ?? new Date();
                const weekday = ((w.getDay() + 6) % 7) + 1; // 1‑7 (Mo–So)
                trigger = { weekday, hour: w.getHours(), minute: w.getMinutes(), repeats: true } as any;
                break;
            }
            case 'monthly': {
                trigger = { seconds: 30 * 24 * 60 * 60, repeats: true };
                break;
            }
        }

        if (!trigger) return;

        await Notifications.scheduleNotificationAsync({
            content: {
                title: '📌 Gewohnheit fällig',
                body: habitTitle,
                data: { repeatType: type },
            },
            trigger,
        });
    };

    /* ───────── Save action ───────── */
    const handleCreateHabit = async () => {
        if (!title || !description) {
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
                repeatType,
                interval: 0,
                startDate: new Date().toISOString(),
                endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
                dueDate: dueDate ? dueDate.toISOString() : undefined,
            });

            await scheduleHabitNotifications(title, repeatType, dueDate);

            Alert.alert('Erfolg', 'Habit wurde gespeichert!');
            router.back();
        } catch (error: any) {
            console.error(error);
            Alert.alert('Fehler beim Speichern.', error.message);
        }
    };

    /* ───────── UI ───────── */
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Habit erstellen</Text>

            <TextInput
                style={styles.input}
                placeholder="Titel"
                value={title}
                onChangeText={setTitle}
            />

            <TextInput
                style={[styles.input, { height: 80 }]}
                placeholder="Beschreibung"
                value={description}
                onChangeText={setDescription}
                multiline
            />

            <Text style={styles.label}>Wiederholung:</Text>
            <Picker
                selectedValue={repeatType}
                onValueChange={v => setRepeatType(v as RepeatType)}
                style={styles.picker}
            >
                <Picker.Item label="Einmalig" value="none" />
                <Picker.Item label="Täglich" value="daily" />
                <Picker.Item label="Wöchentlich" value="weekly" />
                <Picker.Item label="Monatlich" value="monthly" />
            </Picker>

            <Text style={styles.label}>Bis wann möchtest du die Habit aufrechterhalten? (optional):</Text>
            <Button
                title={dueDate ? dueDate.toLocaleString() : 'Datum wählen'}
                onPress={openDatePicker}
            />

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

            <Text style={styles.label}>Priorität:</Text>
            <Picker
                selectedValue={priority}
                onValueChange={v => setPriority(v as Priority)}
                style={styles.picker}
            >
                <Picker.Item label="Einfach" value="easy" />
                <Picker.Item label="Mittel" value="medium" />
                <Picker.Item label="Schwer" value="hard" />
            </Picker>

            <View style={styles.switchRow}>
                <Text style={styles.label}>Planbar durch KI:</Text>
                <Switch value={isPlanableByAI} onValueChange={setIsPlanableByAI} />
            </View>

            <Button title="Speichern" onPress={handleCreateHabit} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'stretch',
        justifyContent: 'center',
        padding: 24,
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
        marginVertical: 8,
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
});
