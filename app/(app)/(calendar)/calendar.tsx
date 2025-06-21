// app/calendar.tsx
import React, { useCallback, useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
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
import { IconButton, Button, Icon } from 'react-native-paper';
import EditEntryModal from '../../../src/components/EditEntryModal';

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

export default function CalendarPage() {
  const router = useRouter();
  const { refresh, prompt } = useLocalSearchParams<{
    refresh?: string;
    prompt?: string;
  }>();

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
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // calendar data
  const [calendarData, setCalendarData] = useState<any[]>([]);
  const [eventsByCalendar, setEventsByCalendar] = useState<
    Record<string, any[]>
  >({});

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
        await refreshAccessToken();
        const token = await AsyncStorage.getItem('google_access_token');
        if (!token) throw new Error('Please sign in with Google first.');
        setAccessToken(token);
        const saved = await getWeeklyPlan();
        setWeeklyPlan(saved);
      } catch (e: any) {
        setError(e.message);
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
    const { day: oldDay, event, originalIndex } = entryToEdit;
    const targetDate = newDate;
    // 1. remove the event at originalIndex
    const oldList = [...weeklyPlan[oldDay]];
    oldList.splice(originalIndex, 1);

    // 2. build updatedPlan
    const updatedPlan: Record<string, DayPlan[]> = { ...weeklyPlan };
    if (oldList.length) {
      updatedPlan[oldDay] = oldList;
    } else {
      delete updatedPlan[oldDay];
    }

    // 3. compute newDayKey
    const dd = String(targetDate.getDate()).padStart(2, '0');
    const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
    const yyyy = targetDate.getFullYear();

    const newDayKey = `${dd}.${mm}.${yyyy}`;

    // 4. insert updated event
    const movedEvent: DayPlan = {
      ...event,
      start: targetDate.toISOString(),
    };
    updatedPlan[newDayKey] = [...(updatedPlan[newDayKey] ?? []), movedEvent];

    // 5. persist & refresh UI
    await saveWeeklyPlan(updatedPlan);
    setWeeklyPlan(updatedPlan);
    handleExitSelection();
    setEditEntryModalVisible(false);
  }

  async function handleDeleteFromPlan(): Promise<void> {
    if (!planWithIds) return;
    const idsToDelete = Array.from(selectedIds);
    // build a new plan without the deleted instanceIds
    const newPlan: Record<string, DayPlan[]> = {};
    Object.entries(planWithIds).forEach(([day, events]) => {
      const kept = events
        .filter(ev => !idsToDelete.includes(ev.instanceId))
        .map(({ instanceId, ...keep }) => keep);
      if (kept.length) {
        newPlan[day] = kept;
      }
    });
    // save updated plan to Supabase
    await saveWeeklyPlan(newPlan);
    // update UI
    setWeeklyPlan(newPlan);
    // clear selection/edit modes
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

  // confirm before pushing to Google Calendar
  function confirmPush() {
    Alert.alert(
      'Confirm upload',
      'Upload all tasks/habits for next week to your Google Calendar?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'OK', onPress: handlePushToGoogleCalendar },
      ],
    );
  }

  // confirm before deleting from Google Calendar
  function confirmDelete() {
    Alert.alert(
      'Confirm delete',
      'Delete all tasks/habits from Google Calendar?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'OK', onPress: handleDeleteFromGoogleCalendar },
      ],
    );
  }

  // push plan to Google Calendar
  async function handlePushToGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await pushPlanToGoogleCalendar();
      setLoading(false);
      Alert.alert('Success', 'Your items were added to Google Calendar.');
    } catch (err) {
      console.error('Google Calendar Push Error:', err);
      Alert.alert('Error', 'Something went wrong. Please try again later.');
    }
  }

  // delete plan from Google Calendar
  async function handleDeleteFromGoogleCalendar(): Promise<void> {
    try {
      setLoading(true);
      await deletePlanFromGoogleCalendar();
      setLoading(false);
      Alert.alert('Deleted', 'All items removed from Google Calendar.');
    } catch (err) {
      console.error('Google Calendar Delete Error:', err);
      Alert.alert('Error', 'Something went wrong. Please try again later.');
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
          title: ev.summary || '(No title)',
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

    try {
      setLoading(true);
      const result = await editWeeklyPlan(prompt || '');
      setLoading(false);
      setWeeklyPlan(result);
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
      <EditEntryModal
        visible={editEntryModalVisible}
        initialDate={editedDate}
        onSave={confirmEditEntry}
        onCancel={() => setEditEntryModalVisible(false)}
      />
      {loading ? (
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
                <BackButton onPress={() => router.navigate('/')} />
              ) : (
                <BackButton onPress={() => setEditMode(false)} />
              )}
              <View style={styles.headerIcons}>
                <ContextBarButton
                  icon="trash-can"
                  iconColor="black"
                  onPress={confirmDelete}
                />
                <ContextBarButton
                  icon="google"
                  iconColor="black"
                  onPress={confirmPush}
                />
              </View>
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.container}
          >
            {editMode ? (
              <View style={!weeklyPlan && styles.editCenter}>
                {editResult && <WeeklyPlanDisplay plan={editResult} />}
                <Text style={styles.editLabel}>Was möchtest du ändern?</Text>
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
                  <Text style={styles.infoText}>No weekly plan available.</Text>
                )}
              </>
            )}
            {error && <Text style={styles.error}>{error}</Text>}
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
  headerIcons: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  editLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111c2d',
    marginBottom: 16,
    textAlign: 'center',
  },
  editInput: { minHeight: 100, textAlignVertical: 'top' },
});
