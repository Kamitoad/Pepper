import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    FlatList, Dimensions, TouchableOpacity,
} from 'react-native';
import {Text, Button, Icon, TouchableRipple} from 'react-native-paper';
import {Task} from '../models/Task';
import {router} from "expo-router";
import {LogBox} from "react-native";
import {doneTodo} from "../services/Todos";

interface Props {
    taskData: Task[];
    onToggle?: (todoId: number, newStatus: boolean) => void;
}

export default function TodoTasks({ taskData, onToggle }: Props) {
    const [todos, setTodos] = useState<Task[]>([]);
    const [editToDoId, setEditToDoId] = useState<number | null>(null);
    const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

    useEffect(() => {
        setTodos(taskData);
    }, [taskData]);

    LogBox.ignoreLogs([
        'VirtualizedLists should never be nested',
    ]);

    const priorityMap: Record<string, string> = {
        easy: 'Niedrig',
        medium: 'Mittel',
        high: 'Hoch',
    };

    const repeatMap: Record<string, string> = {
        none: '',
        daily: 'Täglich',
        weekly: 'Wöchentlich',
        monthly: 'Monatlich',
    };

    const getPriorityIcon = (priority: string) => {
        switch (priority) {
            case 'easy':
                return 'signal-cellular-1';
            case 'medium':
                return 'signal-cellular-2';
            case 'high':
                return 'signal-cellular-3';
            default:
                return 'signal';
        }
    };

    const mapPriority = (priority: string) => priorityMap[priority] ?? priority;
    const mapRepeat = (repeatType: string) => repeatMap[repeatType] ?? repeatType;

    const pressedTask = async (task: Task) => {
        const newStatus = !task.isDone;

        onToggle?.(task.todoId, newStatus);

        try {
            await doneTodo(task.todoId, newStatus);
        } catch (err) {
            console.error('Fehler beim toggeln:', err);
            onToggle?.(task.todoId, task.isDone);
        }
    };

    const holdTask = (todoId: any) => {
        console.log("i was hold uwu");
        router.push({pathname: './todoForm', params: {todoId: String(todoId)}});
    };

    const toggleExpanded = (id: number) => {
        setExpandedItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const renderItem = ({item}: { item: Task }) => (
        <TouchableOpacity onLongPress={() => holdTask(item.todoId)}>
            <View style={[styles.card, item.isDone && styles.cardDone]}>
                <View style={styles.cardButton}>
                <Button
                    style={styles.button}
                    labelStyle={[
                        item.isDone ? styles.xVisible : styles.xHidden,
                        { fontSize: 23 }
                    ]}
                    onPress={() => pressedTask(item)}
                >
                    {item.isDone ? '✓' : ''}
                </Button>
            </View>

                <View style={styles.cardBody}>
                    <TouchableOpacity onPress={() => toggleExpanded(item.todoId)}>
                        <Text
                          style={styles.title}
                          numberOfLines={expandedItems.has(item.todoId) ? undefined : 2}
                          ellipsizeMode="tail"
                        >
                            {item.title}
                        </Text>

                        {item.description && (
                          <>
                              <Text
                                style={styles.description}
                                numberOfLines={expandedItems.has(item.todoId) ? undefined : 4}
                                ellipsizeMode="tail"
                              >
                                  {item.description}
                              </Text>
                          </>
                        )}
                    </TouchableOpacity>

                    <Text style={styles.meta}>
                        <Icon source={getPriorityIcon(item.priority)} size={18} />
                        Priorität: {mapPriority(item.priority)}
                    </Text>

                    {item.dueDate && (
                        <Text style={styles.meta}>
                            <Icon source="calendar-month" size={18}/>
                            {new Date(item.dueDate).toLocaleString('de-DE', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Text>
                    )}

                    {item.repeatType !== 'none' && (
                      <Text style={styles.meta}>
                          <Icon source="repeat" size={18} />
                          Wiederholung: {mapRepeat(item.repeatType)}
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
    cardBody: {
        flex: 1,
        paddingRight: 8,
    },
    cardDone: {
        backgroundColor: '#d4b8a8',
    },
    title: {
        fontSize: 20,
        fontFamily: 'serif',
        fontWeight: 'bold',
        marginBottom: 4,
    },
    description: {
        fontSize: 14,
        marginBottom: 8,
        color: '#444',
        overflow: 'hidden',   // für Sicherheit

    },
    meta: {
        fontSize: 12,
        flexDirection: 'row',
        alignSelf: 'stretch',
        alignItems: 'center',
        color: '#111c2d',
    },
    xVisible: {
        color: '#000',
        fontSize: 32,
        textAlign: 'center',
    },
    xHidden: {
        color: 'transparent',
    },
});
