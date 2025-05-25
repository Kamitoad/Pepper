// app/(app)/todosAndHabits/todoRead.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  BackHandler,
} from 'react-native';
import { Text } from 'react-native-paper';
import { useRouter, useFocusEffect } from 'expo-router';
import { readTask, readHabit } from '../../../src/services/Todos';
import { Task } from '../../../src/models/Task';
import TabSwitch from '../../../src/components/FormElements/TabSwitch';
import NewTaskButton from '../../../src/components/FormElements/NewTaskButton';
import TowerFab from "../../../src/components/Navigation/toweFab";
import { textStyles } from '../../../src/styles/fontStyles';
import BackButton from '../../../src/components/Navigation/BackButton';
import TodoTask from '../../../src/components/TodoTasks';
import SecondaryButton from '../../../src/components/SecondaryButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import { supabase } from '../../../src/utils/supabase';

// Prioritäts-Mapping
const priorityMap: Record<string, number> = { easy: 1, medium: 2, hard: 3 };

export default function TodoRead() {
  const router = useRouter();

  // Hardware-Back → Dashboard
  useFocusEffect(
      useCallback(() => {
        const onBackPress = () => {
          router.push('/');
          return true;
        };
        const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => sub.remove();
      }, [router])
  );

  const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Task[]>([]);
  const [loadedTabs, setLoadedTabs] = useState({ aufgabe: false, habit: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [prioSort, setPrioSort] = useState(false);
  const [prioASC, setPrioASC] = useState(true);
  const [dueDateSort, setDueDateSort] = useState(false);
  const [dueDateASC, setDueDateASC] = useState(true);

  // Toggle done-status
  const handleToggleStatus = (todoId: number, newStatus: boolean) => {
    const updateList = (list: Task[]) =>
        list.map(t => (t.todoId === todoId ? { ...t, isDone: newStatus } : t));
    if (activeTab === 'aufgabe') setTasks(prev => updateList(prev));
    else setHabits(prev => updateList(prev));
  };

  // Tower-ID für direct jump
  const [todoTowerId, setTodoTowerId] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
          .from<{ id: string }>('towers')
          .select('id')
          .eq('type', 'todoTower')
          .single();
      if (!error && data) setTodoTowerId(data.id);
    })();
  }, []);

  // Navigate to Tower
  const goToTower = () => {
    if (todoTowerId) {
      router.push(
          `/game/${todoTowerId}` +
          `?from=module&towerType=todoTower&moduleRoute=/todosAndHabits/todoRead`
      );
    }
  };

  // Navigate to add-task form
  const toAddTask = () => {
    router.push(`/todosAndHabits/todoForm?activeTabParam=${activeTab}`);
  };

  // Fetch tasks/habits once per tab
  useEffect(() => {
    const fetchTodos = async () => {
      if (loadedTabs[activeTab]) return;
      setLoading(true);
      try {
        if (activeTab === 'aufgabe') {
          setTasks(await readTask());
        } else {
          setHabits(await readHabit());
        }
        setLoadedTabs(prev => ({ ...prev, [activeTab]: true }));
        setError(null);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTodos();
  }, [activeTab]);

  // Filter & sort
  const displayedTodos = useMemo(() => {
    const base = activeTab === 'aufgabe' ? tasks : habits;
    return base
        .filter(
            t =>
                t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.description.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .sort((a, b) => {
          if (prioSort) {
            const diff = priorityMap[a.priority] - priorityMap[b.priority];
            return prioASC ? diff : -diff;
          }
          if (dueDateSort) {
            const da = a.dueDate ? new Date(a.dueDate).getTime() : 0;
            const db = b.dueDate ? new Date(b.dueDate).getTime() : 0;
            const diff = da - db;
            return dueDateASC ? diff : -diff;
          }
          return 0;
        });
  }, [
    activeTab,
    tasks,
    habits,
    searchQuery,
    prioSort,
    prioASC,
    dueDateSort,
    dueDateASC,
  ]);

  const openTodos = displayedTodos.filter(t => !t.isDone);
  const doneTodos = displayedTodos.filter(t => t.isDone);
  const labels = {
    aufgabe: { singular: 'Aufgabe', plural: 'Aufgaben' },
    habit: { singular: 'Habit', plural: 'Habits' },
  };

  return (
      <CustomImageBackground imageUrl="bgLong" darken={activeTab === 'habit'}>
        <BackButton onPress={() => router.push('/')} />

        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.container}>
            <Text variant="headlineLarge" style={textStyles.title}>
              Todos
            </Text>

            <View style={styles.tabswitch}>
              <TabSwitch active={activeTab} onChange={setActiveTab} plural />
            </View>

            <Text style={textStyles.label}>Sortieren:</Text>
            <CustomInputfield
                placeholder="Suche Titel oder Beschreibung"
                value={searchQuery}
                onChangeText={setSearchQuery}
            />

            <View style={styles.sortRow}>
              <View style={styles.sortButtonWrapper}>
                <SecondaryButton
                    onPress={() => {
                      setPrioSort(true);
                      setDueDateSort(false);
                      setPrioASC(prev => !prev);
                    }}
                    title={prioSort ? `Priorität ${prioASC ? '▲' : '▼'}` : 'Priorität'}
                    paddingX={0}
                    color={prioSort ? '#b58763' : '#ecdfd8'}
                />
              </View>
              <View style={styles.sortButtonWrapper}>
                <SecondaryButton
                    onPress={() => {
                      setDueDateSort(true);
                      setPrioSort(false);
                      setDueDateASC(prev => !prev);
                    }}
                    title={dueDateSort ? `Fälligkeit ${dueDateASC ? '▲' : '▼'}` : 'Fälligkeit'}
                    paddingX={0}
                    color={dueDateSort ? '#b58763' : '#ecdfd8'}
                />
              </View>
            </View>

            <View style={{ flex: 1, minHeight: 100 }}>
              {loading ? (
                  <ActivityIndicator size="large" />
              ) : error ? (
                  <Text style={styles.error}>Fehler: {error}</Text>
              ) : displayedTodos.length === 0 ? (
                  <Text style={{ textAlign: 'center', marginTop: 20 }}>
                    Keine {labels[activeTab].plural} gefunden.
                  </Text>
              ) : (
                  <>
                    {openTodos.length > 0 && (
                        <>
                          <View style={{ marginBottom: 18, marginTop: 24 }}>
                            <View style={styles.divider} />
                            <Text style={textStyles.heading2}>
                              Offene {labels[activeTab].plural}
                            </Text>
                          </View>
                          <TodoTask taskData={openTodos} onToggle={handleToggleStatus} />
                        </>
                    )}
                    {doneTodos.length > 0 && (
                        <>
                          <View style={{ marginBottom: 18, marginTop: 24 }}>
                            <View style={styles.divider} />
                            <Text style={textStyles.heading2}>
                              Erledigte {labels[activeTab].plural}
                            </Text>
                          </View>
                          <TodoTask taskData={doneTodos} onToggle={handleToggleStatus} />
                        </>
                    )}
                  </>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Tower-Jump Button oberhalb des NewTaskButton */}
        {todoTowerId && <TowerFab onPress={goToTower} style={{ bottom: 120, right: 30 }} />}

        <NewTaskButton onPress={toAddTask} />
      </CustomImageBackground>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    paddingBottom: 100, // Platz für beide Buttons
  },
  container: {
    flex: 1,
    marginVertical: Dimensions.get('window').height / 38,
    width: Dimensions.get('window').width,
    paddingHorizontal: 32,
  },
  tabswitch: {
    marginTop: Dimensions.get('window').height / 40,
    alignSelf: 'center',
    width: Dimensions.get('window').width / 1.2,
  },
  divider: {
    height: 2,
    backgroundColor: '#111c2d',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  sortRow: {
    flexDirection: 'row',
    marginTop: -10,
  },
  sortButtonWrapper: {
    flex: 1,
  },
  error: {
    color: 'red',
    fontSize: 16,
  },
});
