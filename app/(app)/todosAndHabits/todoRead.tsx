import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    ActivityIndicator, ImageBackground, Dimensions, ScrollView,
} from 'react-native';
import {Text} from 'react-native-paper';
import {readTask, readHabit} from '../../../src/services/Todos';
import {task} from '../../../src/models/task';
import TabSwitch from "../../../src/components/FormElements/TabSwitch";
import NewTaskButton from "../../../src/components/FormElements/NewTaskButton";
import {textStyles} from "../../../src/styles/fontStyles";
import BackButton from "../../../src/components/Navigation/BackButton";

export default function TodoRead() {
    const readTaskBool: boolean = true; // true = show tasks, false = show habits
    const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');
    const [todos, setTodos] = useState<task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const toAddTask = () => {
        console.log("yo");
    }

    useEffect(() => {
        const fetchTodos = async () => {
            try {
                const data = readTaskBool ? await readTask() : await readHabit();
                setTodos(data as task[]);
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

    //todo add button comp
    //todo general styling
    //todo task comp
    const renderItem = ({item}: { item: task }) => (
        <View style={styles.card}>
            <Text style={styles.title}>{item.title}</Text>
            {item.description && <Text style={styles.description}>{item.description}</Text>}

            {readTaskBool && item.dueDate && (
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
    );

    return (
        <ImageBackground source={require('../../../src/assets/bg.png')}
                         style={styles.background}>
            <View style={styles.container}>
                <View>
                    <BackButton/>
                    <Text variant="headlineLarge" style={textStyles.title}>Todos</Text>
                </View>
                <View style={styles.tabswitch}>
                    <TabSwitch active={activeTab} onChange={setActiveTab}/>
                </View>
                <FlatList
                    data={todos}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => `${item.title}-${index}`}
                    contentContainerStyle={styles.list}
                />
                <NewTaskButton onPress={toAddTask}/>
            </View>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 2,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
    },
    scrollContainer: {},
    container: {
        marginTop: Dimensions.get('window').height / 40,
        width: Dimensions.get('window').width,
    },
    tabswitch: {
        marginTop: Dimensions.get('window').height / 40,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        width: Dimensions.get('window').width / 1.2,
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
