// app/calendar.tsx
import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  BackHandler,
  Platform,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';

import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import ConfirmButton from '../../../src/components/FormElements/ConfirmButton';
import SecondaryButton from '../../../src/components/SecondaryButton';
import WeeklyPlanDisplay from '../../../src/components/WeeklyPlanDisplay';
import { IconButton } from 'react-native-paper';

import {
  getFurthestDueDate,
  readKINotDoneHabit,
  readKINotDoneTask,
} from '../../../src/services/Todos';
import {
  generateWeeklyPlan,
  getWeeklyPlan,
  saveWeeklyPlan,
  editWeeklyPlan,
  saveThreadId,
} from '../../../src/services/weekplanner';
import type { unifiedEvent } from '../../../src/models/unifiedEvent';

import { refreshAccessToken } from '../../../src/components/GoogleAuth';
import {
  pushPlanToGoogleCalendar,
  deletePlanFromGoogleCalendar,
} from '../../../src/services/GoogleCalendarUtils';

import ContextBarButton from '../../../src/components/ContextBarButton';
import LoadingScreen from '../../../src/components/LoadingScreen';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';

export default function CalendarPage() {
  const router = useRouter();
  const { refresh, prompt } = useLocalSearchParams<{
    refresh?: string;
    prompt?: string;
  }>();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [weeklyPlan, setWeeklyPlan] = useState<any | null>(null);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [editPrompt, setEditPrompt] = useState<string>('');
  const [editResult, setEditResult] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [calendarData, setCalendarData] = useState<any[]>([]);
  const [eventsByCalendar, setEventsByCalendar] = useState<
    Record<string, any[]>
  >({});
  const [showModal, setShowModal] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);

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
      title: 'Was ändert sich hier?',
      text: 'Hier kannst du deinen aktuellen Wochenplan anpassen, falls du merkst, dass die Planung noch nicht zufriedenstellend oder passend ist.',
    },
  ];

  const helpPages: InfoModalPage[] = [
    {
      title: 'Der Wochenplan',
      text: 'Hier siehst du für eine Woche all deine, zur Planung ausgewählten, Termine und Aufgaben direkt und übersichtlich.',
      images: [
        require('../../../src/assets/help/wochenplan_overview_dashboard.jpg'),
      ],
    },
    {
      title: 'Erstellen',
      text: 'Durch das drücken des Buttons kannst du einen Wochenplan für die Woche erstellen! Weitere Hinweise findest du dort.',
      images: [require('../../../src/assets/help/calendar_create_button.jpg')],
    },
    {
      title: 'Bearbeiten',
      text: 'Das Bearbeiten ermöglicht es dir, kleine Änderungen für die Woche schnell vorzunehmen.',
      images: [require('../../../src/assets/help/calender_edit_button.jpg')],
    },
    {
      title: 'Löschen',
      text: 'Durch das drücken des Löschen Button, wird der Wochenplan komplett geleert.',
      images: [require('../../../src/assets/help/calendar_delete_button.jpg')],
    },
    {
      title: 'Zu Google Hinzufügen',
      text: 'Durch das drücken des Google Button, wird der Wochenplan in deinen Google Kalender übertragen.',
      images: [require('../../../src/assets/help/calendar_google_button.jpg')],
    },
  ];

  // Initial load token + saved plan
  useEffect(() => {
    (async () => {
      try {
        await refreshAccessToken();
        const token = await AsyncStorage.getItem('google_access_token');
        if (!token) throw new Error('Bitte zuerst mit Google einloggen.');
        setAccessToken(token);
        const saved = await getWeeklyPlan();
        setWeeklyPlan(saved);
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, []);

  // refresh & generate if navigated with ?refresh=1
  useFocusEffect(
    useCallback(() => {
      if (refresh === '1' && accessToken) {
        fetchCalendarAndGenerate(prompt || '');
      }
    }, [refresh, accessToken]),
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (editMode) {
          setEditMode(false);
          return true;
        }
        return false;
      };

      const sub = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );

      return () => sub.remove();
    }, [editMode]),
  );

  /**
   * Handler to delete only the app-created tasks & habits
   * from Google Calendar (now…+1 Woche).
   */
  async function handleDeleteFromGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await deletePlanFromGoogleCalendar();
      setLoading(false);
      Alert.alert(
        'Gelöscht',
        'Alle Tasks und Habits wurden erfolgreich aus dem Google Kalender gelöscht.',
      );
    } catch (error) {
      console.error('Google Calendar Delete Error:', error);
      Alert.alert(
        'Error',
        'Ups, etwas ist schiefgelaufen. Bitte versuche es später nochmal.',
      );
    }
  }

  function confirmPush() {
    Alert.alert(
      'Hochladen bestätigen',
      'Willst du alle Tasks/Habit der nächsten Woche in deinen Google Kalender hochladen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'OK', onPress: handlePushToGoogleCalendar },
      ],
    );
  }

  function confirmDelete() {
    Alert.alert(
      'Löschen bestätigen',
      'Willst du alle Tasks/Habits aus dem Google Kalender löschen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'OK', onPress: handleDeleteFromGoogleCalendar },
      ],
    );
  }

  async function handlePushToGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await pushPlanToGoogleCalendar();
      setLoading(false);
      Alert.alert(
        'Erfolg',
        'Deine Tasks und Habits wurden im Google Kalender hinzugefügt.',
      );
    } catch (error) {
      console.error('Google Calendar Push Error:', error);
      Alert.alert(
        'Error',
        'Ups, etwas ist schiefgelaufen. Bitte versuche es später nochmal.',
      );
    }
  }

  // fetch Google calendars, events, tasks/habits, then generate plan
  async function fetchCalendarAndGenerate(promptStr: string) {
    setLoading(true);
    setError(null);
    try {
      // load tasks and habits
      const [tasksData, habitsData] = await Promise.all([
        readKINotDoneTask(),
        readKINotDoneHabit(),
      ]);

      // load calendar list
      const calRes = await fetch(
        'https://www.googleapis.com/calendar/v3/users/me/calendarList',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (!calRes.ok)
        throw new Error(
          `Fehler beim Laden der Kalenderliste: ${calRes.status}`,
        );
      const { items: calendars } = await calRes.json();
      setCalendarData(calendars);

      // define time window
      const today = new Date();
      const timeMin = today.toISOString();
      const sevenDaysLater = new Date(today);
      sevenDaysLater.setDate(today.getDate() + 7);
      const timeMax = sevenDaysLater.toISOString();

      // fetch events per calendar
      const byCal: Record<string, any[]> = {};
      await Promise.all(
        calendars.map(async cal => {
          const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
            cal.id,
          )}/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`;
          const res = await fetch(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.ok) {
            const { items = [] } = await res.json();
            byCal[cal.id] = items.filter(ev => {
              const start = new Date(ev.start.dateTime || ev.start.date);
              return start >= today;
            });
          } else {
            console.warn(`Fehler Kalender ${cal.summary}:`, res.status);
            byCal[cal.id] = [];
          }
        }),
      );
      setEventsByCalendar(byCal);

      // unify events
      const googleEvents: unifiedEvent[] = Object.values(byCal)
        .flat()
        .map(ev => ({
          source: 'google',
          title: ev.summary || '(Kein Titel)',
          start: new Date(ev.start.dateTime || ev.start.date),
          end: new Date(ev.end.dateTime || ev.end.date),
          raw: ev,
        }));
      const taskEvents: unifiedEvent[] = tasksData.map(task => ({
        source: 'task',
        title: task.title,
        start: new Date(),
        todoId: task.todoId,
        raw: task,
      }));
      const habitEvents: unifiedEvent[] = habitsData.map(habit => ({
        source: 'habit',
        title: habit.title,
        start: new Date(),
        todoId: habit.todoId,
        raw: habit,
      }));

      const combined: unifiedEvent[] = [
        ...googleEvents,
        ...taskEvents,
        ...habitEvents,
      ].sort((a, b) => a.start.getTime() - b.start.getTime());

      // generate weekly plan
      const plan = await generateWeeklyPlan(combined, promptStr);
      setWeeklyPlan(plan);
      await saveWeeklyPlan(plan);
      setLoading(false);
    } catch (e: any) {
      console.error('Fehler beim Abrufen/Planen:', e);
      setError(e.message);
    }
  }

  function onEdit() {
    setEditPrompt('');
    setEditResult(null);
    setEditMode(true);
  }

  async function onStartEdit() {
    await refreshAccessToken();

    setError(null);
    try {
      setLoading(true);
      const result = await editWeeklyPlan(editPrompt);
      setLoading(false);
      setEditResult(result);
    } catch (e: any) {
      console.error('🔴 onStartEdit error:', e);
      setError(e.message);
    }
  }

  async function onSaveEdit() {
    if (!editResult) return;
    await saveWeeklyPlan(editResult);
    setWeeklyPlan(editResult);
    setEditMode(false);
  }

  function onCreateNew() {
    router.push({
      pathname: '/createWeekplan',
      params: { refresh: '1', prompt },
    });
  }

  if (loading && !weeklyPlan) {
    return (
      <CustomImageBackground imageUrl="bg">
        <View style={styles.center}>
          <LoadingScreen />
        </View>
      </CustomImageBackground>
    );
  }

  return (
    <>
      {loading ? (
        <CustomImageBackground imageUrl="bgLong">
          <LoadingScreen />
        </CustomImageBackground>
      ) : (
        <CustomImageBackground imageUrl="bg">
          <View style={styles.headerContainer}>
            {!editMode ? (
              <BackButton onPress={() => router.navigate('/')} />
            ) : (
              <BackButton onPress={() => setEditMode(false)} />
            )}
            <View style={styles.headerIcons}>
              <ContextBarButton
                icon={'trash-can'}
                iconColor={'black'}
                onPress={confirmDelete}
              />

              <ContextBarButton
                icon={'google'}
                iconColor={'black'}
                onPress={confirmPush}
              />
            </View>
            <IconButton
              iconColor="#111c2d"
              size={40}
              icon="help-circle"
              onPress={() => setShowModal(true)}
              style={{ position: 'absolute', top: 10, right: 10, zIndex: 999 }}
            />
            <InfoModal
              visible={showPromptModal}
              onClose={() => setShowPromptModal(false)}
              pages={helpPromptPages}
            />
            <InfoModal
              visible={showModal}
              onClose={() => setShowModal(false)}
              pages={helpPages}
            />
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.container}
          >
            {editMode ? (
              <View style={!editResult && styles.editCenter}>
                {editResult && <WeeklyPlanDisplay plan={editResult} />}
                <Text style={styles.editLabel}>Was möchtest du ändern?</Text>
                <Text
                  onPress={() => setShowPromptModal(true)}
                  style={{ marginLeft: 20, marginBottom: 10 }}
                >
                  *Deine Antwort wird direkt an eine KI weitergegeben. Klicke
                  hier für mehr Infos.
                </Text>
                <CustomInputfield
                  placeholder="Änderungs-Prompt"
                  value={editPrompt}
                  onChangeText={setEditPrompt}
                  multiline
                  style={styles.editInput}
                />
                {editResult && (
                  <View style={{ marginBottom: 60 }}>
                    <SecondaryButton title="Bearbeiten" onPress={onStartEdit} />
                  </View>
                )}
                <ConfirmButton
                  onPress={editResult ? onSaveEdit : onStartEdit}
                />
              </View>
            ) : (
              <>
                {weeklyPlan ? (
                  <View>
                    <WeeklyPlanDisplay plan={weeklyPlan} />
                  </View>
                ) : (
                  <Text style={styles.infoText}>
                    Kein Wochenplan vorhanden.
                  </Text>
                )}
              </>
            )}

            {error && <Text style={styles.error}>{error}</Text>}
          </ScrollView>

          {/* Floating Action Buttons */}
          {!editMode && (
            <View style={styles.fabContainer}>
              <SecondaryButton
                title="Bearbeiten"
                onPress={onEdit}
                disabled={!weeklyPlan}
              />
              <SecondaryButton title="Erstellen" onPress={onCreateNew} />
            </View>
          )}
        </CustomImageBackground>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 120,
    alignItems: 'stretch',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  editCenter: { paddingTop: 100 },
  editLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111c2d',
    marginBottom: 16,
    textAlign: 'center',
  },
  editInput: { minHeight: 100, textAlignVertical: 'top' },
  infoText: { textAlign: 'center', color: '#888', marginVertical: 16 },
  error: { color: 'red', textAlign: 'center', marginTop: 16 },
  fabContainer: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  button: {
    position: 'absolute',
    top: 20,
    left: 10,
    zIndex: 1000,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  headerIcons: { flexDirection: 'row', marginLeft: 170 },
});
