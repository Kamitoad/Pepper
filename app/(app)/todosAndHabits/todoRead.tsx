import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ScrollView,
  BackHandler,
  LayoutAnimation,
} from 'react-native';
import { IconButton, Text } from 'react-native-paper';
import {
  readTask,
  readHabit,
  updateTask,
  updateHabit,
} from '../../../src/services/Todos';
import { Task } from '../../../src/models/Task';
import TabSwitch from '../../../src/components/FormElements/TabSwitch';
import NewTaskButton from '../../../src/components/FormElements/NewTaskButton';
import TowerFab from '../../../src/components/Navigation/toweFab';
import { textStyles } from '../../../src/styles/fontStyles';
import BackButton from '../../../src/components/Navigation/BackButton';
import { useRouter, useFocusEffect } from 'expo-router';
import TodoTask from '../../../src/components/TodoTasks';
import SecondaryButton from '../../../src/components/SecondaryButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import ContextBarMultiSelect from '../../../src/components/ContextBarMultiSelect';
import { supabase } from '../../../src/utils/supabase';
import { addTaskStatistic } from '../../../src/services/statistic';
import { addTodoCurrency } from '../../../src/services/currency';

import CurrencyDisplay from '../../../src/components/CurrencyDisplay';
import LoadingScreen from '../../../src/components/LoadingScreen';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';

// Mapping for priority
const priorityMap: Record<string, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

function addStatistic() {
  addTaskStatistic(3, false);
}

export default function TodoRead() {
  const router = useRouter();

  // Hardware-Back → Dashboard
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        router.push('/');
        return true;
      };
      const sub = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );
      return () => sub.remove();
    }, [router]),
  );

  const [activeTab, setActiveTab] = useState<'aufgabe' | 'habit'>('aufgabe');

  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Task[]>([]);
  const [loadedTabs, setLoadedTabs] = useState<{
    aufgabe: boolean;
    habit: boolean;
  }>({
    aufgabe: false,
    habit: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedTodos, setSelectedTodos] = useState<Set<number>>(new Set());

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [prioSort, setPrioSort] = useState<boolean>(false);
  const [prioASC, setPrioASC] = useState<boolean>(true);
  const [dueDateSort, setDueDateSort] = useState<boolean>(true);
  const [dueDateASC, setDueDateASC] = useState<boolean>(true);
  const [currencyTrigger, setCurrencyTrigger] = useState<number>(0);
  const [showModal, setShowModal] = useState(false);

  const helpPages: InfoModalPage[] = [
    {
      title: 'ToDo Übersicht',
      text: 'Willkommen bei deiner Übersicht! Hier siehst du aufgelistet alle deine anstehenden Aufgaben!',
      images: [
        require('../../../src/assets/help/todo_overview_dashboardjpg.jpg'),
      ],
    },
    {
      title: 'Aufgaben',
      text: 'Beider jeder Aufgabe sieht man direkt alle wichtigen Eigenschaften, die bei der Erstellung eingestellt worden sind.',
      images: [require('../../../src/assets/help/todo_details.jpg')],
    },
    {
      title: 'Erstellen',
      text: 'Das Erstellen einer Aufgabe geht übrigens über diesen Button!',
      images: [require('../../../src/assets/help/add_todo.jpg')],
    },
    {
      title: 'Erstellen',
      text: 'Bei der Erstellung hinterlegst du ein paar Infos zu deiner Aufgabe! "Von KI Planen lassen" bedeutet, dass diese Aufgabe für deinen persönlichen Wochenplan benutzt werden soll.',
      images: [require('../../../src/assets/help/ki_planung.jpg')],
    },
    {
      title: 'Aufgabe Erledigen',
      text: 'Wenn du deine Aufgabe erldigt hast, drücke einfach auf den braunen Knopf. Somit hast du die Aufgabe erledigt und bekommst eine Belohnung dafür!',
      images: [require('../../../src/assets/help/task_erledigen.jpg')],
    },
    {
      title: 'Aufgabe erweitern',
      text: 'Wenn eine Aufgabe mal eine sehr ausführliche Beschreibung benötigt, kann es vorkommen, dass der Beschreibungstext nicht mehr sichtbar ist.',
      images: [require('../../../src/assets/help/task_expanding_1.jpg')],
    },
    {
      title: 'Aufgabe erweitern',
      text: 'Um dann trotzdem noch deine Beschreibung lesen zu können - einfach die Aufgabe andrücken!',
      images: [require('../../../src/assets/help/task_expanding_2.jpg')],
    },
    {
      title: 'Sortierung',
      text: 'Sortieren geht entweder anhand der Priorität der Aufgabe oder nach der Fälligkeitkeit. Je nachdem was du präferierst.',
      images: [require('../../../src/assets/help/sorting_search.jpg')],
    },
    {
      title: 'Suche',
      text: 'In der Suchleiste kannst du nach bestimmten Wörtern suchen, die in dem Titel oder in der Beschreibung enthalten sind.',
      images: [require('../../../src/assets/help/sorting_search.jpg')],
    },
    {
      title: 'Bearbeiten',
      text: 'Wenn du etwas an einer Aufgabe ändern möchtest - kein Problem! Halte die Aufgabe einfach gedrückt und drücke den bearbeiten Button!',
      images: [require('../../../src/assets/help/todo_edit.jpg')],
    },
    {
      title: 'Was sind Habits?',
      text: 'Wenn du dir neue Gewohnheiten aneignen möchtest, hilft dir das Erstellen von Habits dabei, am Ball zu bleiben!',
      images: [require('../../../src/assets/help/habits_overview.jpg')],
    },
  ];

  // Toggle done-status
  const handleToggleStatus = async (todoId: number, newStatus: boolean) => {
    const list = activeTab === 'aufgabe' ? tasks : habits;
    const oldTask = list.find(t => t.todoId === todoId);
    if (!oldTask) return;

    const updatedTask: Task = { ...oldTask, isDone: newStatus };

    try {
      if (activeTab === 'aufgabe') {
        await updateTask(todoId, { isDone: newStatus });
        setTasks(prev =>
          prev.map(t => (t.todoId === todoId ? updatedTask : t)),
        );
      } else {
        await updateHabit(todoId, { isDone: newStatus });
        setHabits(prev =>
          prev.map(t => (t.todoId === todoId ? updatedTask : t)),
        );
      }

      await addTodoCurrency(updatedTask);

      setCurrencyTrigger(prev => prev + 1);

      setError(null);
    } catch (err: any) {
      setError(err.message || 'Update fehlgeschlagen');
    }
  };

  // Tower-ID für direct jump
  const [todoTowerId, setTodoTowerId] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('towers')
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
          `?from=module&towerType=todoTower&moduleRoute=/todosAndHabits/todoRead`,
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

  useEffect(() => {
    if (selectionMode && selectedTodos.size === 0) {
      setSelectionMode(false);
    }
  }, [selectedTodos]);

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

  // filter and sorting in the frondend
  const displayedTodos = useMemo(() => {
    const base = activeTab === 'aufgabe' ? tasks : habits;
    return base
      .filter(
        t =>
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.description.toLowerCase().includes(searchQuery.toLowerCase()),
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

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (selectionMode) {
          cancelSelection();
          return true;
        }
        return false;
      };

      const sub = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );

      return () => sub.remove();
    }, [selectionMode]),
  );

  function cancelSelection() {
    setSelectionMode(false);
    setSelectedTodos(new Set());
  }

  function handleSoftDelete(ids: number[]) {
    const fadeOutIds = new Set(ids);
    cancelSelection();

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setTasks(prev =>
      prev.map(task =>
        fadeOutIds.has(task.todoId) ? { ...task, fadingOut: true } : task,
      ),
    );
    setHabits(prev =>
      prev.map(habit =>
        fadeOutIds.has(habit.todoId) ? { ...habit, fadingOut: true } : habit,
      ),
    );

    setTimeout(() => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTasks(prev => prev.filter(task => !fadeOutIds.has(task.todoId)));
      setHabits(prev => prev.filter(habit => !fadeOutIds.has(habit.todoId)));
    }, 300);
  }

  const openTodos = displayedTodos.filter(todo => !todo.isDone);
  const doneTodos = displayedTodos.filter(todo => todo.isDone);
  const todosGiven: boolean = openTodos.length + doneTodos.length > 0;

  const labels = {
    aufgabe: { singular: 'Aufgabe', plural: 'Aufgaben' },
    habit: { singular: 'Habit', plural: 'Habits' },
  };

  return (
    <>
      {loading ? (
        <CustomImageBackground imageUrl="bgLong" darken={activeTab === 'habit'}>
          <LoadingScreen />
        </CustomImageBackground>
      ) : (
        <CustomImageBackground imageUrl="bgLong" darken={activeTab === 'habit'}>
          <ContextBarMultiSelect
            visible={selectionMode}
            selectedCount={selectedTodos.size}
            selectedIds={Array.from(selectedTodos)}
            onCancel={cancelSelection}
            onDelete={() => handleSoftDelete(Array.from(selectedTodos))}
          />

          <BackButton
            onPress={() => router.push('/')}
            disabled={selectionMode}
          />
          <IconButton
            iconColor="#111c2d"
            size={40}
            icon="help-circle"
            onPress={() => setShowModal(true)}
            style={{ position: 'absolute', top: 10, right: 10, zIndex: 999 }}
          />
          <InfoModal
            visible={showModal}
            onClose={() => setShowModal(false)}
            pages={helpPages}
          />

          <ScrollView contentContainerStyle={styles.scrollContainer}>
            <View style={styles.container}>
              <View>
                <Text variant="headlineLarge" style={textStyles.title}>
                  Todos
                </Text>
              </View>

              <View style={styles.tabswitch}>
                <TabSwitch active={activeTab} onChange={setActiveTab} plural />
              </View>

              <CurrencyDisplay
                currencyId={1}
                refreshTrigger={currencyTrigger}
              />
              {todosGiven && (
                <>
                  <Text style={textStyles.label}>Sortieren:</Text>

                  <CustomInputfield
                    showSearchIcon={true}
                    placeholder="Suche Titel oder Beschreibung"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />

                  <View style={styles.sortRow}>
                    {activeTab === 'aufgabe' && (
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
                    )}

                    <View style={styles.sortButtonWrapper}>
                      <SecondaryButton
                        onPress={sortTodoDueDate}
                        title={
                          dueDateSort
                            ? `Fälligkeit ${dueDateASC ? '▲' : '▼'}`
                            : 'Fälligkeit'
                        }
                        paddingX={0}
                        color={dueDateSort ? '#b58763' : '#ecdfd8'}
                      />
                    </View>
                  </View>
                </>
              )}

              <View style={{ flex: 1, minHeight: 100 }}>
                {loading ? null : error ? (
                  <Text style={styles.error}>Fehler: {error}</Text>
                ) : !loadedTabs[activeTab] ? null : displayedTodos.length ===
                  0 ? (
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
                        <TodoTask
                          taskData={openTodos}
                          onToggle={handleToggleStatus}
                          onLongSelect={id => {
                            setSelectionMode(true);
                            setSelectedTodos(new Set([id]));
                          }}
                          selectionMode={selectionMode}
                          selectedTodos={selectedTodos}
                          toggleSelection={id => {
                            setSelectedTodos(prev => {
                              const newSet = new Set(prev);
                              newSet.has(id)
                                ? newSet.delete(id)
                                : newSet.add(id);
                              return newSet;
                            });
                          }}
                        />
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
                        <TodoTask
                          taskData={doneTodos}
                          onToggle={handleToggleStatus}
                          onLongSelect={id => {
                            setSelectionMode(true);
                            setSelectedTodos(new Set([id]));
                          }}
                          selectionMode={selectionMode}
                          selectedTodos={selectedTodos}
                          toggleSelection={id => {
                            setSelectedTodos(prev => {
                              const newSet = new Set(prev);
                              newSet.has(id)
                                ? newSet.delete(id)
                                : newSet.add(id);
                              return newSet;
                            });
                          }}
                        />
                      </>
                    )}
                  </>
                )}
              </View>
            </View>
          </ScrollView>
          {/* Tower-Jump Button oberhalb des NewTaskButton */}
          {todoTowerId && (
            <TowerFab onPress={goToTower} style={{ bottom: 120, right: 30 }} />
          )}
          <NewTaskButton onPress={toAddTask} />
        </CustomImageBackground>
      )}
    </>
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
    alignItems: 'center',
    justifyContent: 'center',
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
