// src/components/PromptableTodos.tsx
import React, {useEffect, useState} from 'react';
import {
    View,
    Text,
    Switch,
    FlatList,
    StyleSheet,
    ActivityIndicator, Button, TextInput,
} from 'react-native';
import {readTask, readHabit} from '../../src/services/Todos';
import {supabase} from '../../src/utils/supabase';
import type {task} from '../../src/models/task';
import type {habit} from '../../src/models/habit';
import fetchCalendarData from "./calendar"
import {router} from "expo-router";

export default function PromptableTodos() {
    const [tasks, setTasks] = useState<task[]>([]);
    const [habits, setHabits] = useState<habit[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [prompt, setPrompt] = useState<string>('Ich will nur zwischen 8 und 18 Uhr arbeiten');


    useEffect(() => {
        fetchAll();
    }, []);

    const goToCalendar = () => {
        router.push({
            pathname: '/calendar',
            params: { refresh: '1', userPromt: prompt }
        })
    }

    async function fetchAll() {
        setLoading(true);
        try {
            const [t, h] = await Promise.all([readTask(), readHabit()]);
            // sortiere nach dueDate
            t.sort((a, b) => new Date(a.dueDate || '').getTime() - new Date(b.dueDate || '').getTime());
            setTasks(t);
            setHabits(h);
        } catch (e) {
            console.error('Fetch Fehler:', e);
        } finally {
            setLoading(false);
        }
    }

    async function togglePlanable(id: number | undefined, table: 'task' | 'habit', value: boolean) {
        if (!id) return;
        try {
            await supabase
                .from('todos')
                .update({isPlanableByAI: value})
                .eq('todoId', id);

            // lokal updaten
            if (table === 'task') {
                setTasks(prev => prev.map(x => (x.todoId === id ? {...x, isPlanableByAI: value} : x)));
            } else {
                setHabits(prev => prev.map(x => (x.todoId === id ? {...x, isPlanableByAI: value} : x)));
            }
        } catch (e) {
            console.error('Toggle Fehler:', e);
        }
    }

    function renderTodo({item}: { item: task }) {
        return (
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.title}>📝 {item.title}</Text>
                    {item.description && <Text style={styles.desc}>{item.description}</Text>}
                    <Text style={styles.meta}>Fällig: {new Date(item.dueDate || '').toLocaleString()}</Text>
                </View>
                <Switch
                    value={item.isPlanableByAI}
                    onValueChange={v => togglePlanable(item.todoId, 'task', v)}
                />
            </View>
        );
    }

    function renderHabit({item}: { item: habit }) {
        return (
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.title}>✅ {item.title}</Text>
                    {item.description && <Text style={styles.desc}>{item.description}</Text>}
                    <Text style={styles.meta}>Fällig: {new Date(item.dueDate).toLocaleString()}</Text>
                </View>
                <Switch
                    value={item.isPlanableByAI}
                    onValueChange={v => togglePlanable(item.todoId, 'habit', v)}
                />
            </View>
        );
    }

    if (loading) {
        return <ActivityIndicator style={{marginTop: 50}}/>;
    }

    return (
        <View style={styles.container}>
            <TextInput
                style={styles.input}
                placeholder="Dein Prompt für die KI..."
                value={prompt}
                onChangeText={setPrompt}
            />
            <Text style={styles.header}>Tasks zur Planung</Text>
            <FlatList
                data={tasks}
                keyExtractor={t => String(t.todoId)}
                renderItem={renderTodo}
                ListEmptyComponent={<Text style={styles.empty}>Keine Tasks.</Text>}
            />

            <Text style={[styles.header, {marginTop: 24}]}>Habits zur Planung</Text>
            <FlatList
                data={habits}
                keyExtractor={h => String(h.todoId)}
                renderItem={renderHabit}
                ListEmptyComponent={<Text style={styles.empty}>Keine Habits.</Text>}
            />

            <Button
                title={"Wochenplan Erstellen"}
                onPress={goToCalendar}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 16,
    },
    container: {flex: 1, padding: 16},
    header: {fontSize: 18, fontWeight: '600', marginBottom: 8},
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderColor: '#eee',
    },
    texts: {flex: 1, marginRight: 8},
    title: {fontSize: 16},
    desc: {fontSize: 13, color: '#666'},
    meta: {fontSize: 12, color: '#999', marginTop: 4},
    empty: {textAlign: 'center', color: '#888', padding: 16},
});
