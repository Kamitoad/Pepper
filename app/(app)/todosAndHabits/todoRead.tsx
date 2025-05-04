import React, {useEffect, useState} from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import {readTask, readHabit} from '../../../src/services/Todos';

export default function TodoRead() {
    const readTaskBool: boolean = false;
    const [todos, setTodos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchTodos = async () => {
            try {
                if (readTaskBool) {
                    const data = await readTask();
                    setTodos(data);
                } else {
                    const data = await readHabit();
                    setTodos(data);
                }

            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchTodos();
    }, []);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large"/>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.center}>
                <Text style={styles.error}>Fehler: {error}</Text>
            </View>
        );
    }

    if (todos.length === 0) {
        return (
            <View style={styles.center}>
                <Text>Keine Todos gefunden.</Text>
            </View>
        );
    }

    const renderItem = ({item}: { item: any }) => (
        <View style={styles.card}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
            {readTaskBool && item.dueDate && (
                <Text style={styles.meta}>
                    Fällig: {new Date(item.dueDate).toLocaleString()}
                </Text>
            )}
            <Text style={styles.meta}>Priorität: {item.priority}</Text>
            <Text style={styles.meta}>Planbar durch KI: {item.isPlanableByAI ? 'Ja' : 'Nein'}</Text>
        </View>
    );

    return (
        <FlatList
            data={todos}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
        />
    );
}

const styles = StyleSheet.create({
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    error: {
        color: 'red',
        fontSize: 16,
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
