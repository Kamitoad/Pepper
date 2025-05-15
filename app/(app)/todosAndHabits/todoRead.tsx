import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    ActivityIndicator,
    ImageBackground,
    Dimensions,
    ScrollView,
} from 'react-native';
import { Text } from 'react-native-paper';
import {readTask, readHabit} from '../../../src/services/Todos';
import {Task} from '../../../src/models/Task';
import TabSwitch from "../../../src/components/FormElements/TabSwitch";
import NewTaskButton from "../../../src/components/FormElements/NewTaskButton";
import {textStyles} from "../../../src/styles/fontStyles";
import BackButton from "../../../src/components/Navigation/BackButton";
import {router} from "expo-router";
import TodoTask from "../../../src/components/TodoTasks";
import SecondaryButton from "../../../src/components/SecondaryButton";
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';

// Mapping für Priorität zum Vergleich
const priorityMap: Record<string, number> = {
    easy: 1,
    medium: 2,
    hard: 3,
};

export default function TodoRead() {
    const readTaskBool: boolean = true; // true = show tasks, false = show habits
    const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');
    const [todos, setTodos] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState<string>('');
    const [prioSort, setPrioSort] = useState<boolean>(false);
    const [prioASC, setPrioASC] = useState<boolean>(true);
    const [dueDateSort, setDueDateSort] = useState<boolean>(false);
    const [dueDateASC, setDueDateASC] = useState<boolean>(true);

    const toAddTask = () => {
        router.push({
            pathname: './todoForm',
            params: { activeTabParam: activeTab }
        });
    }

    useEffect(() => {
        const fetchTodos = async () => {
            try {
                const data = readTaskBool ? await readTask() : await readHabit();
                setTodos(data as Task[]);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchTodos();
    }, []);

    // Sortier-Flags umschalten
    function sortTodoPrio() {
        setPrioSort(true);
        setDueDateSort(false);
        setPrioASC(prev => !prev);
    }
    function sortTodoDueDate() {
        setDueDateSort(true);
        setPrioSort(false);
        setDueDateASC(prev => !prev);
    }

    // Filter und Sortierung frontend-seitig
    const displayedTodos = todos
        .filter(todo =>
            todo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            todo.description.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .sort((a, b) => {
            if (prioSort) {
                // nach Priorität sortieren
                const diff = priorityMap[a.priority] - priorityMap[b.priority];
                return prioASC ? diff : -diff;
            }
            if (dueDateSort) {
                // nach dueDate sortieren, null-Werte ans Ende
                const da = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                const db = b.dueDate ? new Date(b.dueDate).getTime() : 0;
                const diff = da - db;
                return dueDateASC ? diff : -diff;
            }
            return 0;
        });

    if (loading) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')} style={styles.background}>
                <View style={styles.smallContainer}>
                    <ActivityIndicator size="large" />
                </View>
            </ImageBackground>
        );
    }

    if (error) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')} style={styles.background}>
                <View style={styles.smallContainer}>
                    <Text style={styles.error}>Fehler: {error}</Text>
                </View>
            </ImageBackground>
        );
    }

    if (displayedTodos.length === 0) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')} style={styles.background}>
                <View style={styles.smallContainer}>
                    <Text>Keine anstehenden Aufgaben!</Text>
                </View>
            </ImageBackground>
        );
    }

    return (
        <ImageBackground source={require('../../../src/assets/bg.png')} style={styles.background}>
            <ScrollView>
                <View style={styles.container}>
                    <View>
                        <BackButton />
                        <Text variant="headlineLarge" style={textStyles.title}>Todos</Text>
                    </View>

                    <View style={styles.tabswitch}>
                        <TabSwitch active={activeTab} onChange={setActiveTab} />
                    </View>

                    {/* Suchfeld */}
                    <View style={styles.searchContainer}>
                        <CustomInputfield
                            placeholder="Titel oder Beschreibung"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>

                    {/* Sortier-Buttons */}
                    <View style={styles.sortRow}>
                        <View style={styles.sortButtonWrapper}>
                            <SecondaryButton
                                onPress={sortTodoPrio}
                                title={
                                    prioSort
                                        ? `Priorität ${prioASC ? '▲' : '▼'}`
                                        : 'Priorität'
                                }
                                paddingX={0}
                                color={prioSort ? '#b58763' : '#ecdfd8'}
                            />
                        </View>
                        <View style={styles.sortButtonWrapper}>
                            <SecondaryButton
                                onPress={sortTodoDueDate}
                                title={
                                    dueDateSort
                                        ? `Due Date ${dueDateASC ? '▲' : '▼'}`
                                        : 'Due Date'
                                }
                                paddingX={0}
                                color={dueDateSort ? '#b58763' : '#ecdfd8'}
                            />
                        </View>
                    </View>

                    <View style={{ flex: 1, marginTop: 10 }}>
                        <TodoTask taskData={displayedTodos} />
                    </View>

                    <NewTaskButton onPress={toAddTask} />
                </View>
            </ScrollView>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
    },
    smallContainer: {
        marginTop: Dimensions.get('window').height / 2,
    },
    container: {
        flex: 1,
        marginVertical: Dimensions.get('window').height / 38,
        width: Dimensions.get('window').width,
    },
    tabswitch: {
        marginTop: Dimensions.get('window').height / 40,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        width: Dimensions.get('window').width / 1.2,
    },
    searchContainer: {
        paddingHorizontal: 20,
        marginTop: 10,
    },
    sortRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 10,
    },
    sortButtonWrapper: {
        flex: 1,
        marginHorizontal: 4,
    },
    error: {
        color: 'red',
        fontSize: 16,
    },
});
