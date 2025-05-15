import React, {useEffect, useState} from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    ActivityIndicator, ImageBackground, Dimensions, ScrollView,
} from 'react-native';
import {Text} from 'react-native-paper';
import {readTask, readHabit} from '../../../src/services/Todos';
import {Task} from '../../../src/models/Task';
import TabSwitch from "../../../src/components/FormElements/TabSwitch";
import NewTaskButton from "../../../src/components/FormElements/NewTaskButton";
import {textStyles} from "../../../src/styles/fontStyles";
import BackButton from "../../../src/components/Navigation/BackButton";
import {router} from "expo-router";
import TodoTask from "../../../src/components/TodoTasks";
import SecondaryButton from "../../../src/components/SecondaryButton";


export default function TodoRead() {
    const readTaskBool: boolean = true; // true = show tasks, false = show habits
    const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');
    const [todos, setTodos] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [prioSort, setPrioSort] = useState<boolean>(false);
    const [prioASC, setPrioASC] = useState<boolean>(false);
    const [dueDateSort, setDueDateSort] = useState<boolean>(false);
    const [dueDateASC, setDueDateASC] = useState<boolean>(false);


    const toAddTask = () => {
        router.push({
            pathname: './todoForm',
            params: { activeTabParam : activeTab }  // hier übergeben wir den aktuellen Tab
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

    async function sortTodoPrio() {
        // berechne die neuen Werte vorab
        const nextPrioASC = !prioASC;

        // setzte die State-Flags
        setPrioSort(true);
        setDueDateSort(false);
        setPrioASC(nextPrioASC);

        // optional: Loading-Zustand
        setLoading(true);
        try {
            // benutze die frisch berechneten Werte
            const data = await readTask(
                /* prioSort    */ true,
                /* prioASC     */ nextPrioASC,
                /* dueDateSort */ false,
                /* dueDateASC  */ dueDateASC
            );
            setTodos(data as Task[]);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function sortTodoDueDate() {
        // berechne den neuen ASC-Status vorab
        const nextDueDateASC = !dueDateASC;

        // setze die Flags für Due-Date-Sortierung und deaktiviere Prioritäts-Sortierung
        setDueDateSort(true);
        setPrioSort(false);
        setDueDateASC(nextDueDateASC);

        // optional: Lade-Spinner anzeigen
        setLoading(true);
        try {
            // Daten mit den frisch berechneten Flags laden
            const data = await readTask(
                /* prioSort    */ false,
                /* prioASC     */ prioASC,
                /* dueDateSort */ true,
                /* dueDateASC  */ nextDueDateASC
            );
            setTodos(data as Task[]);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }




    if (loading) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')}
                             style={styles.background}>
                <View style={styles.smallContainer}>
                    <ActivityIndicator size="large"/>
                </View>
            </ImageBackground>
        );
    }

    if (error) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')}
                             style={styles.background}>
                <View style={styles.smallContainer}>
                    <Text style={styles.error}>Fehler: {error}</Text>
                </View>
            </ImageBackground>
        );
    }

    if (todos.length === 0) {
        return (
            <ImageBackground source={require('../../../src/assets/bg.png')}
                             style={styles.background}>
                <View style={styles.smallContainer}>
                    <Text>Keine anstehenden Aufgaben!</Text>
                </View>
            </ImageBackground>
        );
    }

    return (
        <ImageBackground source={require('../../../src/assets/bg.png')}
                         style={styles.background}>
            <ScrollView>

            <View style={styles.container}>
                <View>
                    <BackButton/>
                    <Text variant="headlineLarge" style={textStyles.title}>Todos</Text>
                </View>
                <View style={styles.tabswitch}>
                    <TabSwitch active={activeTab} onChange={setActiveTab}/>
                </View>
                <View style={{ flexDirection: 'row', paddingHorizontal: 20 }}>
                    <View style={{ flex: 1, marginRight: 2 }}>
                        <SecondaryButton
                            onPress={sortTodoPrio}
                            title={prioSort
                                ? `Priorität ${prioASC ?   '▲' : '▼' }`
                                : 'Priorität'
                            }
                            paddingX={0}
                            color={prioSort ? '#b58763' : '#ecdfd8'}
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 2 }}>
                        <SecondaryButton
                            onPress={sortTodoDueDate}
                            title={dueDateSort
                                ? `Due Date ${dueDateASC ?'▲' : '▼'}`
                                : 'Due Date'
                            }
                            paddingX={0}
                            color={dueDateSort ? '#b58763' : '#ecdfd8'}
                        />
                    </View>
                </View>


                <View style={{flex: 1}}>
                    <TodoTask taskData={todos}/>
                </View>
                <NewTaskButton onPress={toAddTask}/>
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
    scrollContainer: {},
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
    error: {
        color: 'red',
        fontSize: 16,
    },
    list: {
        padding: 16,
    },
});
