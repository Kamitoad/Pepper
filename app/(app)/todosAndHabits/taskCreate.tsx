// src/screens/TaskCreate.tsx
import React, { useState, useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Button,
    Alert,
    Switch,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../../../src/services/Auth';
import { createTask } from '../../../src/services/Todos';
import { useRouter } from 'expo-router';
import {requestPermissions} from "../../../src/services/notifications";

export default function TaskCreate() {
    const { session } = useAuth();
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [dueDate, setDueDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
    const [priority, setPriority] = useState<'easy' | 'medium' | 'hard'>('easy');
    const [isPlanableByAI, setIsPlanableByAI] = useState(false);


    const handleCreateTask = async () => {
        if (!title || !description) {
            Alert.alert('Fehler', 'Bitte fülle alle Pflichtfelder aus.');
            return;
        }
        const ok = await requestPermissions();   // holt POST_NOTIFICATIONS
        if (!ok) {
            Alert.alert('Keine Berechtigung', 'Ohne Benachrichtigungen bleibt die Erinnerung aus.');
        }
        try {
            await createTask({
                title,
                dueDate: dueDate.toISOString(),
                description,
                type: 'task',
                priority,
                isDone: false,
                isPlanableByAI,
                profileId: session?.user.id ?? '',
                repeatType: 'none',
                interval: 0,
                startDate: new Date().toISOString(),
                endDate: new Date().toISOString(),
            });
            Alert.alert('Erfolg', 'Task wurde gespeichert!');
            router.back();
        } catch (error: any) {
            console.error(error);
            Alert.alert('Fehler beim Speichern.', error.message);
        }
    };

    const openDatePicker = () => {
        setPickerMode('date');
        setShowDatePicker(true);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Task erstellen</Text>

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

            <Text style={styles.label}>Fälligkeitsdatum:</Text>
            <Button title={dueDate.toLocaleString()} onPress={openDatePicker} />

            {showDatePicker && (
                <DateTimePicker
                    value={dueDate}
                    mode={pickerMode}
                    display="default"
                    is24Hour={true}
                    onChange={(event, selected) => {
                        // user closed the picker without selecting
                        if (event.type === 'dismissed') {
                            setShowDatePicker(false);
                            setPickerMode('date');
                            return;
                        }

                        if (!selected) return;

                        if (pickerMode === 'date') {
                            // User picked a calendar date – keep the old time values
                            const newDate = new Date(
                                selected.getFullYear(),
                                selected.getMonth(),
                                selected.getDate(),
                                dueDate.getHours(),
                                dueDate.getMinutes(),
                            );
                            setDueDate(newDate);
                            // Now ask for the time
                            setPickerMode('time');
                        } else {
                            // User picked the clock time – combine with existing date parts
                            const finalDate = new Date(
                                dueDate.getFullYear(),
                                dueDate.getMonth(),
                                dueDate.getDate(),
                                selected.getHours(),
                                selected.getMinutes(),
                            );
                            setDueDate(finalDate);
                            // Close the picker and reset for next time
                            setShowDatePicker(false);
                            setPickerMode('date');
                        }
                    }}
                />
            )}

            <Text style={styles.label}>Priorität:</Text>
            <Picker
                selectedValue={priority}
                onValueChange={v => setPriority(v as any)}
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

            <Button title="Speichern" onPress={handleCreateTask} />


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