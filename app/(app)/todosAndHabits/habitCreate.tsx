import React, {useState} from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Button,
    Alert,
    Switch,
} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {useAuth} from '../../../src/services/Auth';
import {createHabit} from '../../../src/services/Todos';
import {useRouter} from 'expo-router';

export default function HabitCreate() {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [duration, setDuration] = useState('');
    const [priority, setPriority] = useState<'easy' | 'medium' | 'hard'>('easy');
    const [isPlanableByAI, setIsPlanableByAI] = useState(false);

    const router = useRouter();
    const {session} = useAuth();

    const handleCreateHabit = async () => {
        if (!title || !description) {
            Alert.alert('Fehler', 'Bitte fülle alle Pflichtfelder aus.');
            return;
        }

        try {
            await createHabit({
                title,
                description,
                duration: duration === '' ? null : parseInt(duration, 10),
                type: 'habit',
                priority,
                isDone: false,
                isPlanableByAI,
                profileId: session?.user.id ?? '',
                repeatType: "daily",
                startDate: '2025-5-6T23:59:00.000Z',
                endDate: '2026-5-6T23:59:00.000Z',
            });
            Alert.alert('Erfolg', 'Habit wurde gespeichert!');
            router.back();
        } catch (error) {
            console.error(error);
            Alert.alert('Fehler beim Speichern.');
        }
    };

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
                <Picker.Item label="Einfach" value="easy"/>
                <Picker.Item label="Mittel" value="medium"/>
                <Picker.Item label="Schwer" value="hard"/>
            </Picker>

            <View style={styles.switchRow}>
                <Text style={styles.label}>Planbar durch KI:</Text>
                <Switch
                    value={isPlanableByAI}
                    onValueChange={setIsPlanableByAI}
                />
            </View>

            <Button title="Speichern" onPress={handleCreateHabit}/>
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
