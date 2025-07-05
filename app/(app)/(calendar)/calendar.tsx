// app/calendar.tsx
import React, { useCallback, useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  BackHandler,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';

import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import ConfirmButton from '../../../src/components/FormElements/ConfirmButton';
import SecondaryButton from '../../../src/components/SecondaryButton';
import WeeklyPlanDisplay from '../../../src/components/WeeklyPlanDisplay';
import { IconButton, Snackbar } from 'react-native-paper';
import EditEntryModal from '../../../src/components/EditEntryModal';

import {
  readKINotDoneHabit,
  readKINotDoneTask,
} from '../../../src/services/Todos';
import {
  generateWeeklyPlan,
  getWeeklyPlan,
  saveWeeklyPlan,
  editWeeklyPlan,
  DayPlan,
} from '../../../src/services/weekplanner';
import type { unifiedEvent } from '../../../src/models/unifiedEvent';

import { refreshAccessToken } from '../../../src/components/GoogleAuth';
import {
  pushPlanToGoogleCalendar,
  deletePlanFromGoogleCalendar,
} from '../../../src/services/GoogleCalendarUtils';

import ContextBarMultiSelect from '../../../src/components/ContextBarMultiSelect';
import ContextBarButton from '../../../src/components/ContextBarButton';
import LoadingScreen from '../../../src/components/LoadingScreen';
import {
  deleteEntriesFromPlan,
  moveEntryInPlan,
} from '../../../src/services/weekplannerUtils';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';
import ErrorModal from '../../../src/components/ErrorModal';
import DuplicateConfirmDialog from '../../../src/components/NutritionPlanner/DuplicateConfirmDialog';

export default function CalendarPage() {
  const router = useRouter();

  const params =
    useLocalSearchParams<{ refresh?: string; prompt?: string }>() || {};
  const { refresh, prompt } = params;

  // authentication & plan state
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [weeklyPlan, setWeeklyPlan] = useState<Record<
    string,
    DayPlan[]
  > | null>(null);
  // editing & selection state
  const [editMode, setEditMode] = useState<boolean>(false);
  const [selectionMode, setSelectionMode] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [editPrompt, setEditPrompt] = useState<string>('');
  const [editResult, setEditResult] = useState<any | null>(null);

  // loading & error state
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisible, setErrorVisible] = useState(false);
  const [dupDialogVisible, setdupDialogVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('Etwas ist schiefgelaufen.');
  const [snackbarMsg, setSnackbarMsg] = useState('Etwas hat funktioniert');
  const [snackbarVisible, setSnackbarVisible] = useState(false);

  // calendar data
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
      title: 'Manuelle Änderungen',
      text: 'Wenn du mal selbst etwas ändern oder löschen möchtest, halte einfach die Aufgabe gedrückt und wähle aus was du machen möchtest.',
      images: [require('../../../src/assets/help/calendar_manual_edit.jpg')],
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

  const planWithIds = useMemo(() => {
    if (!weeklyPlan) return null;
    let counter = 0;
    const result: Record<string, any[]> = {};

    // assert that each value is an array
    for (const [day, events] of Object.entries(weeklyPlan) as [
      string,
      any[],
    ][]) {
      result[day] = events.map(ev => ({
        ...ev,
        instanceId: counter++,
      }));
    }

    return result;
  }, [weeklyPlan]);

  // load token and saved plan on mount
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await refreshAccessToken();
        const token = await AsyncStorage.getItem('google_access_token');
        if (!token) throw new Error(' Bitte erst mit Google einloggen.');
        setAccessToken(token);
        const saved = await getWeeklyPlan();
        setWeeklyPlan(saved);
      } catch (e: any) {
        setError(e.message);
      } finally {
        if (refresh !== '1') {
          setLoading(false);
        }
      }
    })();
  }, []);

  // regenerate plan when navigated with ?refresh=1
  useFocusEffect(
    useCallback(() => {
      if (refresh === '1' && accessToken) {
        fetchCalendarAndGenerate(prompt || '');
      }
    }, [refresh, accessToken]),
  );

  // handle Android back during edit or selection
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (selectionMode || editMode) {
          handleExitSelection();
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );
      return () => sub.remove();
    }, [selectionMode, editMode]),
  );

  // state for entry editing modal
  const [editEntryModalVisible, setEditEntryModalVisible] =
    useState<boolean>(false);
  const [entryToEdit, setEntryToEdit] = useState<{
    day: string;
    event: DayPlan;
    originalIndex: number;
  } | null>(null);
  const [editedDate, setEditedDate] = useState<Date>(new Date());

  // open the edit modal when pencil is pressed
  const handleEditEntry = useCallback(
    (id: number) => {
      if (!planWithIds || !weeklyPlan) return;
      for (const [day, events] of Object.entries(planWithIds)) {
        const idx = events.findIndex(e => e.instanceId === id);
        if (idx !== -1) {
          // strip off instanceId before editing
          const { instanceId, ...plainEvent } = events[idx];
          setEntryToEdit({ day, event: plainEvent, originalIndex: idx });
          setEditedDate(new Date(plainEvent.start));
          setEditEntryModalVisible(true);
          break;
        }
      }
    },
    [planWithIds, weeklyPlan],
  );

  // confirm edit: move event to new date/time and persist

  async function confirmEditEntry(newDate: Date): Promise<void> {
    if (!entryToEdit || !weeklyPlan) return;
    // move the entry within the plan and persist
    const updatedPlan = await moveEntryInPlan(entryToEdit, newDate, weeklyPlan);
    setWeeklyPlan(updatedPlan);
    handleExitSelection();
    setEditEntryModalVisible(false);
  }

  async function handleDeleteFromPlan(): Promise<void> {
    if (!planWithIds) return;
    const idsToDelete = Array.from(selectedIds);
    // remove selected entries and persist
    const newPlan = deleteEntriesFromPlan(planWithIds, idsToDelete);
    await saveWeeklyPlan(newPlan);
    setWeeklyPlan(newPlan);
    handleExitSelection();
  }

  // start multi-select on long press
  const handleLongSelect = useCallback((id: number) => {
    setSelectionMode(true);
    setSelectedIds(new Set([id]));
  }, []);

  async function onSaveEdit() {
    if (!editResult) return;
    await saveWeeklyPlan(editResult);
    setWeeklyPlan(editResult);
    setEditMode(false);
  }

  // toggle selection on tap when in selection mode
  const handleToggleSelect = useCallback((id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  // exit both edit and selection modes
  const handleExitSelection = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
    setEditMode(false);
  }, []);

  // push plan to Google Calendar
  async function handlePushToGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await pushPlanToGoogleCalendar();
      setLoading(false);
      setSnackbarMsg(
        'Deine Tasks/Habits wurden erfolgreich deinem Google Kalendar hinzugefügt',
      );
      setSnackbarVisible(true);
      setdupDialogVisible(false);
    } catch (err) {
      console.error('Google Calendar Push Error:', err);
      setErrorMsg('Da ist etwas schief gelaufen.');
      setErrorVisible(true);
    }
  }

  // delete plan from Google Calendar
  async function handleDeleteFromGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await deletePlanFromGoogleCalendar();
      setLoading(false);
      setSnackbarMsg(
        'Deine Tasks/Habits wurden erfolgreich deinem Google Kalendar gelöscht',
      );
      setSnackbarVisible(true);
      setDeleteDialogVisible(false);
    } catch (err) {
      console.error('Google Calendar Delete Error:', err);
      setErrorMsg('Bitte versuche es erneut');
      setErrorVisible(true);
    }
  }

  // fetch tasks, habits, calendars, events, then generate new plan
  async function fetchCalendarAndGenerate(promptStr: string) {
    setLoading(true);
    setError(null);

    try {
      const [tasksData, habitsData] = await Promise.all([
        readKINotDoneTask(),
        readKINotDoneHabit(),
      ]);

      const calRes = await fetch(
        'https://www.googleapis.com/calendar/v3/users/me/calendarList',
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!calRes.ok) {
        throw new Error(`Error loading calendars: ${calRes.status}`);
      }
      const { items: calendars } = await calRes.json();
      setCalendarData(calendars);

      const today = new Date();
      const timeMin = today.toISOString();
      const timeMax = new Date(
        today.getTime() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();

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
            console.warn(`Calendar ${cal.summary} error:`, res.status);
            byCal[cal.id] = [];
          }
        }),
      );
      setEventsByCalendar(byCal);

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

      const plan = await generateWeeklyPlan(combined, promptStr);
      setWeeklyPlan(plan);
      await saveWeeklyPlan(plan);
      setLoading(false);
    } catch (e: any) {
      console.error('Error fetching or planning:', e);
      setError(e.message);
    }
  }

  // enter edit mode
  function onEdit() {
    setEditMode(true);
  }

  async function onStartEdit() {
    await refreshAccessToken();
    setError(null);

    const existingPlan = await getWeeklyPlan();
    try {
      setLoading(true);
      // ask the AI to revise based on the user's editPrompt
      const result = await editWeeklyPlan(editPrompt, existingPlan);
      setLoading(false);
      // put the returned plan into editResult so it can be shown and confirmed
      setEditResult(result);
    } catch (e: any) {
      console.error('Edit error:', e);
      setError(e.message);
    }
  }

  // navigate to create new plan
  function onCreateNew() {
    router.push({
      pathname: '/createWeekplan',
      params: { refresh: '1', prompt },
    });
  }

  return (
    <>
      <EditEntryModal
        visible={editEntryModalVisible}
        initialDate={editedDate}
        onSave={confirmEditEntry}
        onCancel={() => setEditEntryModalVisible(false)}
      />

      {loading && !weeklyPlan ? (
        // Initial‐Ladezustand, ohne weeklyPlan
        <View style={styles.center}>
          <LoadingScreen />
        </View>
      ) : loading ? (
        // Warte‐Ladezustand, wenn wir neu planen
        <CustomImageBackground imageUrl="bgLong">
          <LoadingScreen />
        </CustomImageBackground>
      ) : (
        <CustomImageBackground imageUrl="bg">
          {/* replace header when in multi-select mode */}
          {selectionMode ? (
            <View style={{ marginBottom: 20 }}>
              <ContextBarMultiSelect
                visible={selectionMode}
                selectedCount={selectedIds.size}
                selectedIds={Array.from(selectedIds)}
                onCancel={handleExitSelection}
                onDelete={handleDeleteFromPlan}
                onEdit={handleEditEntry}
                weekplanner={true}
              />
            </View>
          ) : (
            <View style={styles.headerContainer}>
              {!editMode ? (
                <BackButton onPress={() => router.push('/')} />
              ) : (
                <BackButton onPress={() => setEditMode(false)} />
              )}
              <View style={styles.headerIcons}>
                <ContextBarButton
                  icon="trash-can"
                  iconColor="black"
                  onPress={() => setDeleteDialogVisible(true)}
                />
                <ContextBarButton
                  icon="google"
                  iconColor="black"
                  onPress={() => setdupDialogVisible(true)}
                />
              </View>
              <IconButton
                iconColor="#111c2d"
                size={40}
                icon="help-circle"
                onPress={() => setShowModal(true)}
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  zIndex: 999,
                }}
              />
              <ErrorModal
                visible={errorVisible}
                onClose={() => setErrorVisible(false)}
                message={errorMsg}
              />
              <DuplicateConfirmDialog
                visible={dupDialogVisible}
                onConfirm={handlePushToGoogleCalendar}
                onCancel={() => setdupDialogVisible(false)}
                title="Hochladen bestätigen"
                message="Willst du alle Tasks/Habits der nächsten Woche in deinen Google Kalendar hochladen?"
              />
              <DuplicateConfirmDialog
                visible={deleteDialogVisible}
                onConfirm={handleDeleteFromGoogleCalendar}
                onCancel={() => setDeleteDialogVisible(false)}
                title="Löschen bestätigen"
                message="Willst du alle Tasks/Habits aus deinem Google Kalendar löschen?"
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
          )}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.container}
          >
            {editMode ? (
              <View style={!weeklyPlan && styles.editCenter}>
                {editResult && (
                  <Text style={{ textAlign: 'center' }}>
                    Vorläufiger Wochenplan, bitte unten bestätigen
                  </Text>
                )}
                {editResult && <WeeklyPlanDisplay plan={editResult} />}
                <Text style={styles.editLabel}>Was möchtest du ändern?</Text>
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
                      marginBottom: 20,
                    }}
                  >
                    *Deine Antwort wird direkt an eine KI weitergegeben. Klicke
                    hier für mehr Infos.
                  </Text>
                </View>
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
                {planWithIds ? (
                  <WeeklyPlanDisplay
                    plan={planWithIds}
                    selectionMode={selectionMode}
                    selectedIds={Array.from(selectedIds)}
                    onLongSelect={handleLongSelect}
                    onToggleSelect={handleToggleSelect}
                  />
                ) : (
                  <Text style={styles.infoText}>
                    Kein Wochenplan vorhanden.
                  </Text>
                )}
              </>
            )}
            {error && (
              <Text testID="error-message" style={styles.error}>
                {error}
              </Text>
            )}
          </ScrollView>

          {!editMode && !selectionMode && (
            <View style={styles.fabContainer}>
              <SecondaryButton
                title="Bearbeiten"
                onPress={onEdit}
                disabled={!weeklyPlan}
              />
              <SecondaryButton title="Erstellen" onPress={onCreateNew} />
            </View>
          )}
          <Snackbar
            visible={snackbarVisible}
            onDismiss={() => setSnackbarVisible(false)}
            duration={3000}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#617782',
              borderRadius: 15,
              borderWidth: 3,
              borderColor: '#111c2d',
              borderStyle: 'solid',
              width: '90%',
            }}
          >
            {snackbarMsg}
          </Snackbar>
        </CustomImageBackground>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 120,
    alignItems: 'stretch',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editCenter: {
    paddingTop: 100,
  },
  infoText: {
    textAlign: 'center',
    color: '#888',
    marginVertical: 16,
  },
  error: {
    color: 'red',
    textAlign: 'center',
    marginTop: 16,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  headerIcons: { flexDirection: 'row', marginLeft: 170 },
  editLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111c2d',
    marginBottom: 16,
    textAlign: 'center',
  },
  editInput: { minHeight: 100, textAlignVertical: 'top' },
});
