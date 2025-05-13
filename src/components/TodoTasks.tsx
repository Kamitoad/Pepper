import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    FlatList, Dimensions, TouchableOpacity, TouchableHighlight,
} from 'react-native';
import {Text} from 'react-native-paper';
import {task} from '../models/task';
import {textStyles} from "../styles/fontStyles";

export default function TodoTasks({taskData}) {
    const [todos, setTodos] = useState<task[]>([]);

    useEffect(() => {
        const fetchTodos = async () => {
            setTodos(taskData);
        };

        fetchTodos();
    }, []);

    const pressedTask = (task: task) => {
        console.log("i been pressed uwu");
    }

    const holdTask = (task: task) => {
        console.log("i was hold uwu");
    }

    const renderItem = ({item}: { item: task }) => (
        <TouchableHighlight onPress={() => pressedTask(item)} onLongPress={()=>holdTask(item)}>
            <View style={styles.card}>
                <Text style={styles.title}>{item.title}</Text>
                {item.description && <Text style={styles.description}>{item.description}</Text>}

                {item.dueDate && (
                    <Text style={styles.meta}>
                        Fällig: {new Date(item.dueDate).toLocaleString('de-DE', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                    </Text>
                )}

                <Text style={styles.meta}>Typ: {item.type}</Text>
                <Text style={styles.meta}>Priorität: {item.priority}</Text>
                <Text style={styles.meta}>Planbar durch KI: {item.isPlanableByAI ? 'Ja' : 'Nein'}</Text>

                {item.repeatType !== 'none' && (
                    <Text style={styles.meta}>
                        Wiederholung: {item.repeatType}
                        {item.interval ? ` (alle ${item.interval} Tage)` : ''}
                    </Text>
                )}
            </View>
        </TouchableHighlight>

    );

    return (
        <View>
            <FlatList
                data={todos}
                renderItem={renderItem}
                keyExtractor={(item, index) => `${item.title}-${index}`}
                contentContainerStyle={styles.list}
                scrollEnabled={true}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: Dimensions.get('window').height / 40,
        width: Dimensions.get('window').width,
    },
    list: {
        padding: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        elevation: 3,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 6,
        shadowOffset: {width: 0, height: 3},
    },
    title: {
        fontSize: 18,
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
        color: '#666',
    },
});
