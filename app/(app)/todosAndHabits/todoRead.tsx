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

export default function TodoRead() {
    const readTaskBool: boolean = true; // true = show tasks, false = show habits
    const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');
    const [todos, setTodos] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
