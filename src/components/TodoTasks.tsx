import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    FlatList, Dimensions, TouchableOpacity, TouchableHighlight, Touchable,
} from 'react-native';
import {Text, Button, Icon, TouchableRipple} from 'react-native-paper';
import {Task} from '../models/Task';
import {textStyles} from "../styles/fontStyles";
import {router} from "expo-router";
import {LogBox} from "react-native";
import {doneTodo} from "../services/Todos";
import { IconButton } from 'react-native-paper';

export default function TodoTasks({taskData}) {
    const [todos, setTodos] = useState<Task[]>([]);
    const [editToDoId, setEditToDoId] = useState<number | null>(null);

    useEffect(() => {
        setTodos(taskData);
    }, [taskData]);

    LogBox.ignoreLogs([
        'VirtualizedLists should never be nested',
    ]);

    const pressedTask = async (task: Task) => {
        const newStatus = !task.isDone;

        // Optimistisches UI-Update
        setTodos(prev =>
            prev.map(t =>
                t.todoId === task.todoId ? { ...t, isDone: newStatus } : t
            )
        );

        // Backend-Call im Hintergrund und Rollback bei Fehler
        try {
            console.log("doneTodo")
            await doneTodo(task.todoId, newStatus);
        } catch (err) {
            console.error('Fehler beim toggeln:', err);
            setTodos(prev =>
                prev.map(t =>
                    t.todoId === task.todoId ? { ...t, isDone: task.isDone } : t
                )
            );
        }
    };

    const holdTask = (todoId: any) => {
        console.log("i was hold uwu");
        router.push({pathname: './todoForm', params: {todoId: String(todoId)}});
    };

    const renderItem = ({item}: { item: Task }) => (
        <TouchableOpacity onLongPress={() => holdTask(item.todoId)}>
            <View style={styles.card}>
                <View style={styles.cardButton}>
                <Button
                    style={styles.button}
                    labelStyle={[
                        item.isDone ? styles.xVisible : styles.xHidden,
                        { fontSize: 23 }     // hier die gewünschte Schriftgröße
                    ]}
                    onPress={() => pressedTask(item)}
                >
                    {item.isDone ? '✓' : ''}
                </Button>
            </View>

                <View style={styles.cardBody}>
                    <Text style={styles.title}>{item.title}</Text>
                    {item.description && <Text style={styles.description}>{item.description}</Text>}

                    {item.dueDate && (
                        <Text style={styles.meta}>
                            <Icon source="calendar-month" size={24}/>
                            {new Date(item.dueDate).toLocaleString('de-DE', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Text>
                    )}

                    <Text style={styles.meta}>Priorität: {item.priority}</Text>

                    {item.repeatType !== 'none' && (
                        <Text style={styles.meta}>
                            Wiederholung: {item.repeatType}
                            {item.interval ? ` (alle ${item.interval} Tage)` : ''}
                        </Text>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <FlatList
            data={todos}
            renderItem={renderItem}
            keyExtractor={(item, index) => `${item.title}-${index}`}
            contentContainerStyle={styles.list}
            style={[{flexGrow: 1}]}
        />
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: Dimensions.get('window').height / 40,
        width: Dimensions.get('window').width,
    },
    list: {
        padding: 24,
    },
    card: {
        backgroundColor: '#ecdfd8',
        borderRadius: 22,
        borderStyle: 'solid',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        borderWidth: 5,
        padding: 10,
        marginBottom: 16,
    },
    cardButton: {
        marginRight: 10,
    },
    button: {
        borderStyle: 'solid',
        borderWidth: 4,
        borderRadius: '100%',
        paddingVertical: 8,
        borderColor: '#111c2d',
        color: 'transparent',
        backgroundColor: '#b58763',
    },
    cardBody: {},
    title: {
        fontSize: 24,
        fontFamily: 'serif',
        fontWeight: 'bold',
        marginBottom: 4,
    },
    description: {
        fontSize: 14,
        marginBottom: 8,
        color: '#444',
    },
    meta: {
        fontSize: 12,
        flexDirection: 'row',
        alignSelf: 'stretch',
        alignItems: 'center',
        color: '#111c2d',
    },
    xVisible: {
        color: '#000',        // Farbe des X
        fontSize: 32,         // Größe des X
        textAlign: 'center',
    },
    xHidden: {
        color: 'transparent', // unsichtbar, wenn isDone false
    },
});
