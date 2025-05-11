import React, {useEffect, useState} from 'react';
import {Button, ScrollView, Text, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {getFurthestDueDate, readKINotDoneHabit, readKINotDoneTask} from '../../src/services/Todos';
import {unifiedEvent} from '../../src/models/unifiedEvent';
import {generateWeeklyPlan} from '../../src/services/weekplanner';
import WeeklyPlanDisplay from './weeklyPlanDisplay';

export default function CalendarPage() {
    const [calendarData, setCalendarData] = useState<any>(null)
    const [accessToken, setAccessToken] = useState<string | null>(null)
    const [eventsByCalendar, setEventsByCalendar] = useState<Record<string, any[]>>({})
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState<boolean>(false)

    const [tasks, setTasks] = useState<any[]>([]);
    const [habits, setHabits] = useState<any[]>([]);

    const [allEvents, setAllEvents] = useState<unifiedEvent[]>([]);
    const [weeklyPlan, setWeeklyPlan] = useState<any | null>(null);

    useEffect(() => {
        const loadToken = async () => {
            try {
                const token = await AsyncStorage.getItem('google_access_token');
                if (!token) {
                    setError('Kein Zugriffstoken gefunden. Bitte zuerst mit Google einloggen.');
                    return;
                }
                setAccessToken(token);
            } catch (err) {
                setError('Fehler beim Laden des Zugriffstokens.');
                console.error(err);
            }
        };

        loadToken();
    }, []);

    async function fetchCalendarData() {
        // 1) Tasks & Habits laden
        const [tasksData, habitsData] = await Promise.all([readKINotDoneTask(), readKINotDoneHabit()]);
        setTasks(tasksData);
        setHabits(habitsData);

        if (!accessToken) return;

        setLoading(true);
        try {
            // 2) Kalenderliste holen
            const calRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
                headers: {Authorization: `Bearer ${accessToken}`},
            });
            const {items: calendars} = await calRes.json();
            setCalendarData(calendars);

            // 3) Events parallel für jeden Kalender holen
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
                    const res = await fetch(url, {headers: {Authorization: `Bearer ${accessToken}`}});

                    if (res.ok) {
                        const {items = []} = await res.json();
                        eventsByCal[cal.id] = items.filter(ev => {
                            const start = new Date(ev.start.dateTime || ev.start.date);
                            return start >= today;
                        });
                    } else {
                        console.warn(`Fehler Kalender ${cal.summary}:`, res.status);
                        eventsByCal[cal.id] = [];
                    }
                })
            );
            setEventsByCalendar(eventsByCal);

            // 4) Alle Events vereinheitlichen
            const googleEvents: unifiedEvent[] = Object.values(eventsByCal)
                .flat()
                .map(ev => ({
                    source: 'google' as const,
                    title: ev.summary || '(Kein Titel)',
                    start: new Date(ev.start?.dateTime || ev.start?.date),
                    end: ev.end ? new Date(ev.end?.dateTime || ev.end?.date) : undefined,
                    raw: ev,
                }));
            const taskEvents: unifiedEvent[] = tasksData.map(task => ({
                source: 'task' as const,
                title: task.title,
                start: new Date(today),
                raw: task,
            }));
            const habitEvents: unifiedEvent[] = habitsData.map(habit => ({
                source: 'habit' as const,
                title: habit.title,
                start: new Date(today),
                raw: habit,
            }));

            const combinedEvents = [...googleEvents, ...taskEvents, ...habitEvents].sort(
                (a, b) => a.start.getTime() - b.start.getTime()
            );
            setAllEvents(combinedEvents);

            // 5) EINMALIGer KI-Aufruf mit allen Daten zusammen
            const plan = await generateWeeklyPlan(
                combinedEvents,
                "Ich will nur zwischen 8 und 18 Uhr arbeiten."
            );
            setWeeklyPlan(plan);
        } catch (err) {
            console.error('Fehler beim Abrufen der Kalenderdaten oder Planen:', err);
            setError('Fehler beim Laden oder Planen.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <ScrollView contentContainerStyle={{padding: 16}}>
            <Text style={{fontSize: 20, fontWeight: 'bold', marginBottom: 16}}>Google Kalender Übersicht</Text>

            {error && <Text style={{color: 'red', marginBottom: 16}}>{error}</Text>}

            <Button
                title={loading ? 'Lade...' : 'Kalender & Termine laden'}
                onPress={fetchCalendarData}
                disabled={loading}
            />

            {/* Anzeige des KI-Wochenplans */}
            {weeklyPlan && (
                <View style={{marginTop: 32}}>
                    <WeeklyPlanDisplay plan={weeklyPlan}/>
                </View>
            )}

            {/* ... (alle bestehenden Task/Habit/Calendar-Anzeigen wie bisher) */}
        </ScrollView>
    );
}
