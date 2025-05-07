import React, { useState } from 'react';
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
// import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../../../src/services/Auth';
import { createTask } from '../../../src/services/Todos';
import { useRouter } from 'expo-router';

export default function TaskCreate() {

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [duration, setDuration] = useState('');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [priority, setPriority] = useState<'easy' | 'medium' | 'hard'>('easy');
    const [isPlanableByAI, setIsPlanableByAI] = useState(false);

    const router = useRouter();
    const { session } = useAuth();

    const handleCreateTask = async () => {
        if (!title || !description ) {
            Alert.alert('Fehler', 'Bitte fülle alle Pflichtfelder aus.');
            return;
        }

        try {
            await createTask({
                title,
                dueDate: '2025-06-12T23:59:00.000Z',
                description,
                duration: duration === '' ? null : parseInt(duration, 10),
                type: 'task',
                priority,
                isDone: false,
                isPlanableByAI,
                profileId: session?.user.id ?? '',
                repeatType: 'weekly',
                interval: 2,
                startDate: '2025-5-6T23:59:00.000Z',
                endDate: '2026-5-6T23:59:00.000Z',
            });
            Alert.alert('Erfolg', 'Task wurde gespeichert!');
            router.back();
        } catch (error) {
            console.error(error);
            Alert.alert('Fehler beim Speichern.');
        }
    };

    const onChangeDate = (event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) {
            setDueDate(selectedDate);
        }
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
                style={styles.input}
                placeholder="Beschreibung"
                value={description}
                onChangeText={setDescription}
                multiline
            />

            <TextInput
                style={styles.input}
                placeholder="Duration in mins"
                value={duration}
                onChangeText={(text) => {
                    const numeric = text.replace(/[^0-9]/g, '');
                    setDuration(numeric);
                }}
                keyboardType="numeric"
                multiline={false}
            />






            <Text style={styles.label}>Priorität:</Text>
            <Picker
                selectedValue={priority}
                onValueChange={(itemValue) => setPriority(itemValue as 'easy' | 'medium' | 'hard')}
                style={styles.picker}
            >
                <Picker.Item label="Einfach" value="easy" />
                <Picker.Item label="Mittel" value="medium" />
                <Picker.Item label="Schwer" value="hard" />
            </Picker>

            <View style={styles.switchRow}>
                <Text style={styles.label}>Planbar durch KI:</Text>
                <Switch
                    value={isPlanableByAI}
                    onValueChange={setIsPlanableByAI}
                />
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
});
