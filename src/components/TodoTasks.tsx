import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  LogBox,
  Platform,
  UIManager,
  LayoutAnimation,
} from 'react-native';
import { Text, Button, Icon } from 'react-native-paper';
import { Task } from '../models/Task';
import { router } from 'expo-router';

import { doneTodo } from '../services/Todos';
import { addTodoCurrency } from '../services/currency';
import { addTaskStatistic } from '../services/statistic';

type TaskWithFade = Task & { fadingOut?: boolean };

interface Props {
  taskData: Task[];
  onToggle?: (todoId: number, newStatus: boolean) => void;
  onLongSelect?: (id: number) => void;
  selectionMode?: boolean;
  selectedTodos?: Set<number>;
  toggleSelection?: (id: number) => void;
}

export default function TodoTasks({
  taskData,
  onToggle,
  onLongSelect,
  selectionMode,
  selectedTodos,
  toggleSelection,
}: Props) {
  const [todos, setTodos] = useState<TaskWithFade[]>([]);
  const [editToDoId, setEditToDoId] = useState<number | null>(null);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    setTodos(taskData);
  }, [taskData]);

  LogBox.ignoreLogs(['VirtualizedLists should never be nested']);

  const priorityMap: Record<string, string> = {
    easy: 'Niedrig',
    medium: 'Mittel',
    hard: 'Hoch',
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
      case 'hard':
        return 'signal-cellular-3';
      default:
        return 'signal';
    }
  };

  const convertTimeToMinutesAndHours = (time: number) => {
    const hours = Math.floor(time / 60);
    const minutes = time % 60;
    return `${hours > 0 ? `${hours} Stunden ` : ''}${minutes} Minuten`;
  };

  const mapPriority = (priority: string) => priorityMap[priority] ?? priority;
  const mapRepeat = (repeatType: string) => repeatMap[repeatType] ?? repeatType;

  const pressedTask = async (task: Task) => {
    const newStatus = !task.isDone;

    onToggle?.(task.todoId, newStatus);

    let priority: number = 0;
    switch (task.priority) {
      case 'easy':
        priority = 0;
        break;
      case 'medium':
        priority = 1;
        break;
      case 'hard':
        priority = 2;
        break;
    }

    if (task.type === 'habit') {
      priority = 3;
    }

    try {
      await doneTodo(task.todoId, newStatus);
      await addTaskStatistic(priority, task.isDone);
    } catch (err) {
      console.error('Fehler beim toggeln:', err);
      onToggle?.(task.todoId, task.isDone);
    }
  };

  const holdTask = (todoId: any) => {
    router.push({ pathname: './todoForm', params: { todoId: String(todoId) } });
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

  if (
    Platform.OS === 'android' &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTodos(taskData);
  }, [taskData]);

  const renderItem = ({ item }: { item: TaskWithFade }) => (
    <TouchableOpacity
      onLongPress={() => {
        if (selectionMode) {
          toggleSelection?.(item.todoId);
        } else {
          onLongSelect?.(item.todoId);
        }
      }}
      onPress={() => {
        if (selectionMode) {
          toggleSelection?.(item.todoId);
        } else {
          toggleExpanded(item.todoId);
        }
      }}
    >
      <View
        style={[
          styles.card,
          item.isDone && styles.cardDone,
          selectedTodos?.has(item.todoId) && styles.cardSelected,
          item.fadingOut && styles.fadingOut,
        ]}
      >
        <View style={styles.cardButton}>
          <Button
            onPress={() => pressedTask(item)}
            compact
            style={item.isDone ? styles.buttonChecked : styles.button}
            labelStyle={[
              item.isDone ? styles.xVisible : styles.xHidden,
              { fontSize: 23 },
            ]}
          >
            {item.isDone ? (
              <Icon size={40} source="check" />
            ) : (
              <Icon size={40} source="check" color="#b58763" />
            )}
          </Button>
        </View>

        <View style={styles.cardBody}>
          <Text
            style={[
              styles.title,
              selectedTodos?.has(item.todoId) && styles.textSelected,
            ]}
            numberOfLines={expandedItems.has(item.todoId) ? undefined : 2}
            ellipsizeMode="tail"
          >
            {item.title}
          </Text>

          {item.type === 'task' && (
            <Text
              style={[
                styles.meta,
                selectedTodos?.has(item.todoId) && styles.textSelected,
              ]}
            >
              <Icon
                color={selectedTodos?.has(item.todoId) ? 'white' : '#111c2d'}
                source={getPriorityIcon(item.priority)}
                size={18}
              />
              Priorität: {mapPriority(item.priority)}
            </Text>
          )}

          {item.duration > 0 && (
            <Text
              style={[
                styles.meta,
                selectedTodos?.has(item.todoId) && styles.textSelected,
              ]}
            >
              <Icon
                color={selectedTodos?.has(item.todoId) ? 'white' : '#111c2d'}
                source="timer-outline"
                size={18}
              />
              Dauer: {convertTimeToMinutesAndHours(item.duration)}
            </Text>
          )}

          {item.dueDate && (
            <Text
              style={[
                styles.meta,
                selectedTodos?.has(item.todoId) && styles.textSelected,
              ]}
            >
              <Icon
                color={selectedTodos?.has(item.todoId) ? 'white' : '#111c2d'}
                source="calendar-month"
                size={18}
              />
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
            <Text
              style={
                selectedTodos?.has(item.todoId)
                  ? styles.metaSelected
                  : styles.meta
              }
            >
              <Icon
                source="repeat"
                size={18}
                color={selectedTodos?.has(item.todoId) ? 'white' : '#111c2d'}
              />
              Wiederholung: {mapRepeat(item.repeatType)}
              {item.interval ? ` (alle ${item.interval} Tage)` : ''}
            </Text>
          )}

          {item.description && (
            <Text
              style={[
                styles.description,
                selectedTodos?.has(item.todoId) && styles.textSelected,
              ]}
              numberOfLines={expandedItems.has(item.todoId) ? undefined : 4}
              ellipsizeMode="tail"
            >
              {item.description}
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
      style={[{ flexGrow: 1 }]}
    />
  );
}

const styles = StyleSheet.create({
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
    borderColor: '#111c2d',
  },
  cardSelected: {
    borderColor: '#111c2d',
    backgroundColor: '#617782',
  },
  textSelected: {
    color: '#ffffff',
  },
  fadingOut: {
    opacity: 0.3,
    transform: [{ scale: 0.98 }],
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
  },
  meta: {
    fontSize: 12,
    color: '#111c2d',
  },
  metaSelected: {
    color: 'white',
  },
  list: {},

  cardButton: {
    marginRight: 10,
  },
  button: {
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#b58763',
    margin: 0,
    padding: 0,
    minWidth: 0,
  },
  buttonChecked: {
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#b58763',
    margin: 0,
    padding: 0,
    minWidth: 0,
  },
  xVisible: {
    color: '#000',
    fontSize: 32,
    textAlign: 'center',
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  xHidden: {
    color: 'transparent',
  },
});
