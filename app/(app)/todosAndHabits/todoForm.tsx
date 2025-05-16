import React, { useEffect, useState } from 'react';
import {
    View,
    StyleSheet,
    Alert,
    ScrollView,
} from 'react-native';
import { Text } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../../../src/services/Auth';
import {
    createHabit,
    createTask,
    getSingleTodo,
    updateHabit,
    updateTask,
} from '../../../src/services/Todos';
import * as NotificationsService from '../../../src/services/notifications';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { textStyles } from '../../../src/styles/fontStyles';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import OptionPickerButtonGroup from '../../../src/components/FormElements/OptionPickerButtonGroup';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import CustomSwitchRow from '../../../src/components/FormElements/CustomSwitchRow';
import DurationPickerField from '../../../src/components/FormElements/DurationPickerField';
import RepeatPickerField from '../../../src/components/FormElements/RepeatPickerField';
import DatePickerField from '../../../src/components/FormElements/DatePickerField';
import ConfirmButton from '../../../src/components/FormElements/ConfirmButton';
import TabSwitch from '../../../src/components/FormElements/TabSwitch';
import BackButton from '../../../src/components/Navigation/BackButton';
import { Task } from '../../../src/models/Task';
import { Habit } from '../../../src/models/Habit';

export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

export default function todoForm() {
    const params = useLocalSearchParams();
    const { todoId } = useLocalSearchParams<{ todoId?: string }>();
    const { activeTabParam } = useLocalSearchParams<{ activeTabParam?: string }>();

    // Initial tab: use activeTabParam if provided, otherwise fallback to params.type logic
    const initialTab: 'aufgabe' | 'habit' =
        activeTabParam === 'aufgabe' || activeTabParam === 'habit'
            ? activeTabParam
            : (params.type === 'aufgabe' || params.type === 'habit'
                ? params.type
                : 'habit');
    const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>(initialTab);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [isPlanableByAI, setIsPlanableByAI] = useState(false);
    const [priority, setPriority] = useState<'easy' | 'medium' | 'hard'>('easy');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [repeatType, setRepeatType] = useState<RepeatType>(
      activeTab === 'aufgabe' ? 'none' : 'daily'
    );
    const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
    const router = useRouter();
    const { session } = useAuth();

    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(0);

    const [editMode, setEditMode] = useState(false);
    const [editTaskBool, setEditTaskBool] = useState(false);
    const [initializing, setInitializing] = useState<boolean>(!!todoId);

    const priorityOptions = [
        { label: 'niedrig', value: 'easy' },
        { label: 'mittel', value: 'medium' },
        { label: 'hoch', value: 'hard' },
    ] as const;

    useEffect(() => {
        setRepeatType(activeTab === 'aufgabe' ? 'none' : 'daily');
    }, [activeTab]);

    useEffect(() => {
        if (!todoId) {
            setInitializing(false);
            return;
        }
        (async () => {
            const todo: Task | Habit = await getSingleTodo(todoId);
            setEditMode(true);
            setTitle(todo.title);
            setDescription((todo as any).description ?? '');
            setIsPlanableByAI(todo.isPlanableByAI);
            setPriority(todo.priority);
            setRepeatType(todo.repeatType);
            if (todo.dueDate) setDueDate(new Date(todo.dueDate));
            const dur = (todo as any).duration ?? 0;
            setHours(Math.floor(dur / 60));
            setMinutes(dur % 60);
            setActiveTab(todo.type === 'task' ? 'aufgabe' : 'habit');
            setEditTaskBool(todo.type === 'task');
            setInitializing(false);
        })();
    }, [todoId]);

    if (initializing) {
        return null;
    }
    /* ───────── Helpers ───────── */


    const scheduleTodoNotifications = async (
        title: string,
        type: RepeatType,
        date: Date | null,
        usedTab: 'habit' | 'aufgabe',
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
                title: usedTab == 'habit' ? '📌 Gewohnheit fällig' : '📌 Aufgabe fällig',
                body: title,
                data: {repeatType: type},
            },
            trigger,
        });
        console.log('Notification scheduled:', {
            title: usedTab == 'habit' ? '📌 Gewohnheit fällig' : '📌 Aufgabe fällig',
            body: title,
            data: {repeatType: type},
        });
    };

    /* ───────── Save action ───────── */


    const handleCreateTodo = async () => {
        if (!title) {
            Alert.alert('Fehler', 'Bitte gebe einen Titel ein.');
            return;
        }

        try {

            if (activeTab === 'aufgabe') {
                await createTask({
                    title,
                    description,
                    type: 'task',
                    priority,
                    isDone: false,
                    isPlanableByAI,
                    profileId: session?.user.id ?? '',
                    repeatType: repeatType,
                    dueDate: dueDate ? dueDate.toISOString() : undefined,
                    duration: hours * 60 + minutes,
                });
                await scheduleTodoNotifications(title, repeatType, dueDate, 'aufgabe');

                Alert.alert('Erfolg', 'Aufgabe wurde gespeichert!', [
                    {
                        text: 'OK',
                        onPress: () => router.back(),
                    },
                ]);
            } else {
                await createHabit({
                    title,
                    description,
                    type: 'habit',
                    isDone: false,
                    isPlanableByAI,
                    profileId: session?.user.id ?? '',
                    repeatType: repeatType,
                    dueDate: dueDate ? dueDate.toISOString() : undefined,
                    duration: hours * 60 + minutes,
                });
                await scheduleTodoNotifications(title, repeatType, dueDate, 'habit');

                Alert.alert('Erfolg', 'Habit wurde gespeichert!', [
                    {
                        text: 'OK',
                        onPress: () => router.back(),
                    },
                ]);
            }


        } catch (error) {
            console.error(error);
            Alert.alert('Fehler beim Speichern.');
        }
    };

    const handleEditTodo = async () => {
        if (!title || !todoId) {
            Alert.alert('Fehler', 'Titel fehlt oder ID ungültig.');
            return;
        }
        try {
            const common = {
                title,
                description,
                priority,
                isPlanableByAI,
                repeatType,
                dueDate: dueDate?.toISOString(),
                duration: hours * 60 + minutes,
            };
            if (activeTab === 'aufgabe') {
                await updateTask(Number(todoId), common);
            } else {
                await updateHabit(Number(todoId), common);
            }
            await scheduleTodoNotifications(title, repeatType, dueDate, activeTab);
            Alert.alert('Erfolg', 'Änderungen gespeichert!', [
                {text: 'OK', onPress: () => router.back()},
            ]);
        } catch (err) {
            console.error(err);
            Alert.alert('Fehler beim Aktualisieren.');
        }
    };

    /* ───────── UI ───────── */
    return (
        <CustomImageBackground imageUrl="bgLong" darken={activeTab === 'habit'}>
            <BackButton/>
            <ScrollView contentContainerStyle={habitCreateStyles.scrollContainer}>

                <View style={habitCreateStyles.container}>

                    <Text variant="headlineLarge"
                          style={textStyles.title}>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</Text>
                    {editMode && (
                        <Text variant="headlineLarge" style={textStyles.subtitle}>bearbeiten</Text>
                    )}
                    {!editMode && (
                        <Text variant="headlineLarge" style={textStyles.subtitle}>erstellen</Text>
                    )}
                    {!editMode && (
                        <TabSwitch active={activeTab} onChange={setActiveTab}/>
                    )}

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

                    {activeTab === 'aufgabe' && (
                      <>
                          <Text style={habitCreateStyles.label}>Priorität:</Text>
                          <OptionPickerButtonGroup
                            options={priorityOptions.map(o => o.label)}
                            selected={priorityOptions.find(o => o.value === priority)?.label}
                            onSelect={(label) => {
                                const selected = priorityOptions.find(o => o.label === label);
                                if (selected) setPriority(selected.value);
                            }}
                          />
                      </>

                    )}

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

                    <RepeatPickerField
                      value={repeatType}
                      onChange={setRepeatType}
                      label={'Wiederholung'}
                      isHabit={activeTab !== 'aufgabe'}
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

                    <ConfirmButton onPress={editMode ? handleEditTodo : handleCreateTodo}/>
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
