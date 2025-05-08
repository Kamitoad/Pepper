import React, {useState} from 'react';
import {
    View,
    StyleSheet,
    TextInput,
    Button,
    Alert,
    Switch,
} from 'react-native';
import {Text} from 'react-native-paper';
import {useAuth} from '../../../src/services/Auth';
import {createHabit} from '../../../src/services/Todos';
import {useRouter} from 'expo-router';
import {textStyles} from "../../../src/styles/fontStyles";
import CustomImageBackground from "../../../src/components/CustomImageBackground";
import OptionPickerButtonGroup from "../../../src/components/FormElements/OptionPickerButtonGroup";
import CustomInputfield from "../../../src/components/FormElements/CustomInputfield";
import CustomSwitchRow from "../../../src/components/FormElements/CustomSwitchRow";

export default function habitCreate() {
    const [activeTab, setActiveTab] = useState<'aufgaben' | 'habits'>('habits');

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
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
      <CustomImageBackground imageUrl="bgLong" darken>
          <Text variant="headlineLarge" style={textStyles.title}>Habit</Text>
          <Text variant="headlineLarge" style={textStyles.subtitle}>erstellen</Text>

          <View style={habitCreateStyles.container}>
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
                style={{ minHeight: 100, textAlignVertical: 'top' }}
              />
              <CustomSwitchRow
                label="Planbar durch KI"
                value={isPlanableByAI}
                onToggle={setIsPlanableByAI}
              />

            <Text style={habitCreateStyles.label}>Priorität:</Text>
              <OptionPickerButtonGroup
                options={['niedrig', 'mittel', 'hoch']}
                selected={priority}
                onSelect={(val) => setPriority(val as 'easy' | 'medium' | 'hard')}
              />

            <View style={habitCreateStyles.switchRow}>
                <Text style={habitCreateStyles.label}>Planbar durch KI:</Text>
                <Switch
                    value={isPlanableByAI}
                    onValueChange={setIsPlanableByAI}
                />
            </View>

            <Button title="Speichern" onPress={handleCreateHabit}/>
        </View>
      </CustomImageBackground>
    );
}

const habitCreateStyles = StyleSheet.create({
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
