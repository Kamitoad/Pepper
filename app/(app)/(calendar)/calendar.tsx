// app/calendar.tsx
import React, {useCallback, useState} from 'react';
import {Button, ScrollView, Text, TextInput, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useRouter, useLocalSearchParams, useFocusEffect} from 'expo-router';

import {
    getFurthestDueDate,
    readKINotDoneHabit,
    readKINotDoneTask
} from '../../../src/services/Todos';
import {unifiedEvent} from '../../../src/models/unifiedEvent';
import {
    generateWeeklyPlan,
    getWeeklyPlan,
    saveWeeklyPlan,
    editWeeklyPlan,
    saveThreadId
} from '../../../src/services/weekplanner';
import WeeklyPlanDisplay from '../../../src/components/weeklyPlanDisplay';

export default function CalendarPage() {
    const router = useRouter();
    const [calendarData, setCalendarData] = useState<any>(null);
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [editPrompt, setEditPromt] = useState<string | null>(null);
    const [eventsByCalendar, setEventsByCalendar] = useState<Record<string, any[]>>({});
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [editMode, setEditMode] = useState<boolean>(false);
    const [tasks, setTasks] = useState<any[]>([]);
    const [habits, setHabits] = useState<any[]>([]);
    const [allEvents, setAllEvents] = useState<unifiedEvent[]>([]);
    const [weeklyPlan, setWeeklyPlan] = useState<any | null>(null);
    const [editWeeklyPlanSave, setEditWeeklyPlanSave] = useState<any | null>(null);

    const {refresh, prompt} = useLocalSearchParams<{ refresh?: string, prompt: string }>();


    // Initial load of token + saved plan
    React.useEffect(() => {
        const init = async () => {
            try {
                const token = await AsyncStorage.getItem('google_access_token');
                console.log(token)
                if (!token) throw new Error('Bitte zuerst mit Google einloggen.');
                setAccessToken(token);

                const saved = await getWeeklyPlan();
                setWeeklyPlan(saved);

            } catch (e: any) {
                console.warn('Initiales Laden fehlgeschlagen:', e);
                setError(e.message);
            }
        };
        init();
    }, []);

    // Only run fetchCalendarData once when navigated with ?refresh=1
    useFocusEffect(
        useCallback(() => {
            if (refresh === '1') {
                setLoading(true);
                fetchCalendarData(prompt)
                    .catch(err => console.error(err))
                    .finally(() => {
                        // remove the query param so it won't run again on focus
                        // router.replace({pathname: '/calendar'});
                    });
            }
        }, [refresh, accessToken])
    );

    // gets the Google calendar Data and starts the new generation of a weekplan
    async function fetchCalendarData(prompt: string) {
        const [tasksData, habitsData] = await Promise.all([
            readKINotDoneTask(),
            readKINotDoneHabit()
        ]);
        setTasks(tasksData);
        setHabits(habitsData);

        if (!accessToken) return;

        setLoading(true);
        try {
            const calRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (!calRes.ok) {
                // hier kannst du die genaue Fehlermeldung aus calRes.status oder calRes.statusText holen
                throw new Error(`Fehler beim Laden der Kalenderliste: ${calRes.status} ${calRes.statusText}`);
            }
            const { items: calendars } = await calRes.json();
            setCalendarData(calendars);

            const today = new Date();
            const timeMin = today.toISOString();
            const sevenDaysLater = new Date(today);
            sevenDaysLater.setDate(today.getDate() + 7);
            const timeMax = sevenDaysLater.toISOString();

            const eventsByCal: Record<string, any[]> = {};
            await Promise.all(
                calendars.map(async cal => {
                    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
                        cal.id
                    )}/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`;
                    const res = await fetch(url, {
                        headers: {Authorization: `Bearer ${accessToken}`}
                    });
                    if (res.ok) {
                        const {items = []} = await res.json();
                        eventsByCal[cal.id] = items.filter(ev => {
                            const start = new Date(ev.start.dateTime || ev.start.date);
                            return start >= today;
                        });
                    } else {
                        console.warn(
                            `Fehler Kalender ${cal.summary}:`,
                            res.status
                        );
                        eventsByCal[cal.id] = [];
                    }
                })
            );
            setEventsByCalendar(eventsByCal);

            const googleEvents: unifiedEvent[] = Object.values(eventsByCal)
                .flat()
                .map(ev => ({
                    source: 'google' as const,
                    title: ev.summary || '(Kein Titel)',
                    start: new Date(ev.start?.dateTime || ev.start?.date),
                    end: ev.end ? new Date(ev.end?.dateTime || ev.end?.date) : undefined,
                    raw: ev
                }));
            const taskEvents: unifiedEvent[] = tasksData.map(task => ({
                source: 'task' as const,
                title: task.title,
                start: new Date(today),
                todoId: task.todoId,
                raw: task
            }));
            const habitEvents: unifiedEvent[] = habitsData.map(habit => ({
                source: 'habit' as const,
                title: habit.title,
                start: new Date(today),
                todoId: habit.todoId,
                raw: habit
            }));

            const combinedEvents = [
                ...googleEvents,
                ...taskEvents,
                ...habitEvents
            ].sort((a, b) => a.start.getTime() - b.start.getTime());
            setAllEvents(combinedEvents);

            const plan = await generateWeeklyPlan(
                combinedEvents,
                prompt
            );
            setWeeklyPlan(plan);
            await saveWeeklyPlan(plan);

        } catch (err) {
            console.error('Fehler beim Abrufen der Kalenderdaten oder Planen:', err);
            setError('Fehler beim Laden oder Planen.');
        } finally {
            setLoading(false);
        }
    }

    // send to createWeekplan page
    function sendToCreateWeekplan() {
        router.push({
            pathname: '/createWeekplan',
        });
    }

    // sets EditMode true to show User Page to accept newly edited plan
    function editCalendarData() {
        setEditMode(true);
    }

    // calls AI to edit and newly plan the already existing weekplan
    async function startEditWeeklyPlan() {
        setLoading(true);
        const plan = await editWeeklyPlan(editPrompt);
        setEditWeeklyPlanSave(plan)
        setLoading(false);
    }

    // saves the newly edited plan in the db
    async function saveEditWeeklyPlan() {
        await saveWeeklyPlan(editWeeklyPlanSave);
        setEditMode(false);
        setWeeklyPlan(editWeeklyPlanSave);
    }

    return (
        <ScrollView contentContainerStyle={{padding: 16}}>

            {/*being shown after "Bearbeiten" is pressed*/}
            {editMode && (
                <View>
                    <Text>Hier eingeben, was du verändern möchtest</Text>
                    <TextInput
                        placeholder="Dein Prompt für die KI zum Verändern des Wochenplans"
                        value={editPrompt}
                        onChangeText={setEditPromt}
                    />
                    <Button
                        title={loading ?"Lade..." : "Wochenplan bearbeiten"}
                        onPress={startEditWeeklyPlan}
                        disabled={loading}
                    />
                </View>
            )}


            {/*is shown when edited Plan is being shown */}
            {editWeeklyPlanSave && editMode && (
                <View style={{marginTop: 32}}>
                    <Text>Bestätige unten den neu generierten Wochenplan</Text>
                    <WeeklyPlanDisplay plan={editWeeklyPlanSave}/>

                    <View style={{marginTop: 32}}>
                        <Button title="Speichern"
                        onPress={saveEditWeeklyPlan}/>
                    </View>
                </View>
            )}

            {/* is normally shown, header and Button to create Weekplan*/}
            {!editMode && (
                <View>
                    <Text style={{fontSize: 20, fontWeight: 'bold', marginBottom: 16}}>
                        Google Kalender Übersicht
                    </Text>
                    <Button
                    title={loading ? 'Lade...' : 'Wochenplan neu erstellen'}
                    onPress={sendToCreateWeekplan}
                    disabled={loading}
                />
                </View>
            )}

            {/*Errorhandling*/}
            {error && (
                <Text style={{color: 'red', marginBottom: 16}}>{error}</Text>
            )}

            {/*is shown when Page is initially loaded and when nothing is loading or being edited*/}
            {/*shows the saved plan and the editing button*/}
            {weeklyPlan && !loading && !editMode && (
                <View style={{marginTop: 32}}>
                    <WeeklyPlanDisplay plan={weeklyPlan}/>

                    <View style={{marginTop: 32}}>
                        <Button title="Bearbeiten" onPress={editCalendarData}/>
                    </View>
                </View>
            )}
        </ScrollView>
    );
}
