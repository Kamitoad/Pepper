// app/createWeekplan.tsx
import React, { useEffect, useState, useRef } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import ConfirmButton from '../../../src/components/FormElements/ConfirmButton';
import { readTask, readHabit } from '../../../src/services/Todos';
import { supabase } from '../../../src/utils/supabase';
import type { Task } from '../../../src/models/Task';
import type { Habit } from '../../../src/models/Habit';
import LoadingScreen from '../../../src/components/LoadingScreen';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';
import { Icon, IconButton } from 'react-native-paper';

interface Item {
  id: number | undefined;
  title: string;
  description?: string;
  selected: boolean;
  type: 'task' | 'habit';
}

// SwitchButton extracted from CustomBooleanSwitchRow
function SwitchButton({
                        value,
                        onToggle,
                      }: {
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [value]);

  const onPressIn = () => {
    onToggle(!value);
    Animated.spring(pressScale, {
      toValue: 0.9,
      speed: 30,
      bounciness: 0,
      useNativeDriver: false,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 20,
      bounciness: 0,
      useNativeDriver: false,
    }).start();
  };

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 28],
  });
  const backgroundColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#f3e6dd', '#D4B8A8'],
  });

  return (
    <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[styles.switchOuter, { backgroundColor }]}>
        <Animated.View
          style={[
            styles.switchThumb,
            { transform: [{ translateX }, { scale: pressScale }] },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

export default function CreateWeekplanPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string>('');
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const helpPromptPages: InfoModalPage[] = [
    {
      title: 'Hinweis!',
      text: 'Hier wird mit einer KI gearbeiten. Alles was in dieses Feld eingebenen wird, wird direkt an eine KI weitergegeben und verarbeitet.',
    },
    {
      title: 'Tipps zum Prompting',
      text: 'Achte darauf möglichst konkret und präzise deine Wünsche zu formulieren. Beispiel: \n morgens arbeiten ❌ \n Von 9-15 Uhr ist Arbeitszeit, danach... ✔',
    },
    {
      title: 'Was passiert hier?',
      text: 'Dein Prompt wird für den Wochenplan wird direkt an die KI weitergeleitet und daraus wird ermittelt, was der beste Wochenplan für dich ist! Dabei werden deine ausgewählten Aufgaben und deine Wünsche im Prompt berücksichtigt.',
    },
  ];

  const helpPages: InfoModalPage[] = [
    {
      title: 'Das Erstellen',
      text: 'Für das Erstellen werden 2 Dinge benötigt. Einmal deine Anweisung an die KI (Hinweise dazu unter "*Deine Antwort wird direkt an eine KI weitergegeben...") und die Aufgaben, die du Planen möchtest.',
      images: [require('../../../src/assets/help/calendar_create_tasks.jpg')],
    },
    {
      title: 'Aufgaben auswählen',
      text: 'Du hast hier eine Übersicht von all deinen Aufgaben und Habits. Du kannst hier nochmal entscheiden, welche für die Wochenplanung berücksichtigt werden sollen und welche nicht.',
      images: [require('../../../src/assets/help/calendar_create_input.jpg')],
    },
  ];

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [t, h] = await Promise.all([readTask(), readHabit()]);
      t.sort(
        (a, b) =>
          new Date(a.dueDate || '').getTime() -
          new Date(b.dueDate || '').getTime(),
      );
      setTasks(t);
      setHabits(h);
    } catch (e) {
      console.error('Fetch Fehler:', e);
    } finally {
      setLoading(false);
    }
  }

  async function togglePlanable(
    id: number | undefined,
    table: 'task' | 'habit',
    value: boolean,
  ) {
    if (!id) return;
    try {
      await supabase
        .from('todos')
        .update({ isPlanableByAI: value })
        .eq('todoId', id);
      if (table === 'task')
        setTasks(prev =>
          prev.map(x =>
            x.todoId === id ? { ...x, isPlanableByAI: value } : x,
          ),
        );
      else
        setHabits(prev =>
          prev.map(x =>
            x.todoId === id ? { ...x, isPlanableByAI: value } : x,
          ),
        );
    } catch (e) {
      console.error('Toggle Fehler:', e);
    }
  }

  function goToCalendar() {
    router.push({ pathname: '/calendar', params: { refresh: '1', prompt } });
  }

  if (loading) return <LoadingScreen />;

  const items: Item[] = [
    ...tasks.map(t => ({
      id: t.todoId,
      title: t.title,
      description: t.description,
      selected: t.isPlanableByAI,
      type: 'task' as const,
    })),
    ...habits.map(h => ({
      id: h.todoId,
      title: h.title,
      description: h.description,
      selected: h.isPlanableByAI,
      type: 'habit' as const,
    })),
  ];

  return (
    <CustomImageBackground imageUrl="bg">
      <BackButton />
      <Text style={styles.header}>Wochenplan erstellen</Text>
      <IconButton
        iconColor="#111c2d"
        size={40}
        icon="help-circle"
        onPress={() => setShowModal(true)}
        style={{ position: 'absolute', top: 5, right: 5, zIndex: 999 }}
      />
      <InfoModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        pages={helpPages}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
      >
        <InfoModal
          visible={showPromptModal}
          onClose={() => setShowPromptModal(false)}
          pages={helpPromptPages}
        />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '80%',
          }}
        >
          <IconButton
            size={20}
            style={{
              borderWidth: 3,
              borderColor: '#111c2d',
              backgroundColor: '#617782',
              borderRadius: 40,
            }}
            icon="information"
            onPress={() => setShowPromptModal(true)}
            iconColor="white"
          />
          <Text
            onPress={() => setShowPromptModal(true)}
            style={{
              textDecorationLine: 'underline',
              marginLeft: 10,
            }}
          >
            *Deine Antwort wird direkt an eine KI weitergegeben. Klicke
            hier für mehr Infos.
          </Text>
        </View>
        <CustomInputfield
          placeholder="Was ist dir wichtig, für deinen Wochenplan?"
          style={styles.input}
          value={prompt}
          onChangeText={setPrompt}
          multiline
        />

        {items.map(item => (
          <View
            key={String(item.id)}
            style={[
              styles.taskItem,
              item.type === 'habit' ? styles.habitItem : styles.taskItemBase,
            ]}
          >
            <View style={styles.taskText}>
              <Text style={styles.taskTitle}>{item.title}</Text>
              {item.description ? (
                <Text style={styles.taskDescription}>{item.description}</Text>
              ) : null}
            </View>
            <View style={styles.switchContainer}>
              <SwitchButton
                value={item.selected}
                onToggle={val => togglePlanable(item.id, item.type, val)}
              />
              <Text style={styles.switchLabel}>KI einbeziehen</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Floating Action Button */}
      <View style={styles.fabContainer}>
        <ConfirmButton onPress={goToCalendar} />
      </View>
    </CustomImageBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: {
    padding: 24,
    paddingTop: 80,
    paddingBottom: 120,
    alignItems: 'stretch',
  },
  header: {
    fontSize: 27,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#111c2d',
    marginTop: 20,
  },
  input: { minHeight: 100, textAlignVertical: 'top' },
  // base for both
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  taskItemBase: { backgroundColor: '#ecdfd8' },
  habitItem: { backgroundColor: '#D4B8A8' },
  taskText: { flex: 1 },
  taskTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111c2d',
    marginBottom: 4,
  },
  taskDescription: { fontSize: 14, color: '#111c2d' },
  switchContainer: { alignItems: 'center' },
  switchOuter: {
    width: 60,
    height: 34,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#ecdfd8',
    padding: 4,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 24,
    backgroundColor: '#b58763',
    borderWidth: 3,
    borderColor: '#000',
    position: 'absolute',
  },
  switchLabel: { fontSize: 10, color: '#111c2d', marginTop: 4 },
  // Floating Action Button container
  fabContainer: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
