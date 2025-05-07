import React, { useEffect, useState } from 'react';
import { Button, ScrollView, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getFurthestDueDate, readTask, readHabit } from '../../src/services/Todos';
import { unifiedEvent } from '../../src/models/unifiedEvent';
import { generateWeeklyPlan } from '../../src/services/weekplanner';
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

    const fetchCalendarData = async () => {
        const [tasksData, habitsData] = await Promise.all([readTask(), readHabit()]);
        setTasks(tasksData || []);
        setHabits(habitsData || []);

        const today = new Date();
        const timeMin = today.toISOString();

        const sevenDaysLater = new Date();
        sevenDaysLater.setDate(today.getDate() + 7);
        const timeMax = sevenDaysLater.toISOString();


        if (!accessToken) return;

        try {
            setLoading(true);
            const calendarRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            if (!calendarRes.ok) throw new Error(`Fehler beim Abrufen der Kalender: ${calendarRes.status}`);

            const calendarList = await calendarRes.json();
            setCalendarData(calendarList);

            const eventsResult: Record<string, any[]> = {};

            for (const calendar of calendarList.items) {
                const eventsUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
                    calendar.id
                )}/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime&maxResults=1000`;
                const eventsRes = await fetch(eventsUrl, {
                    headers: { Authorization: `Bearer ${accessToken}` },
                });

                if (eventsRes.ok) {
                    const eventsData = await eventsRes.json();
                    const rawEvents = eventsData.items || [];

                    eventsResult[calendar.id] = rawEvents.sort((a, b) => {
                        const startA = new Date(a.start?.dateTime || a.start?.date).getTime();
                        const startB = new Date(b.start?.dateTime || b.start?.date).getTime();
                        return startA - startB;
                    });

                    const googleEvents: unifiedEvent[] = Object.values(eventsResult)
                        .flat()
                        .map(ev => ({
                            source: 'google',
                            title: ev.summary || '(Kein Titel)',
                            start: new Date(ev.start?.dateTime || ev.start?.date),
                            end: ev.end ? new Date(ev.end?.dateTime || ev.end?.date) : undefined,
                            raw: ev,
                        }));

                    const taskEvents: unifiedEvent[] = tasksData.map(task => ({
                        source: 'task',
                        title: task.title || '(Kein Titel)',
                        start: new Date(task.dueDate),
                        raw: task,
                    }));

                    const habitEvents: unifiedEvent[] = habitsData.map(habit => ({
                        source: 'habit',
                        title: habit.title || '(Kein Titel)',
                        start: new Date(habit.dueDate),
                        raw: habit,
                    }));

                    const combinedEvents = [...googleEvents, ...taskEvents, ...habitEvents].sort(
                        (a, b) => a.start.getTime() - b.start.getTime()
                    );

                    setAllEvents(combinedEvents);

                    const userPromt: string = "Ich will bitte von 8 bis 18 uhr nur meine todos bearbeiten und sonst frei haben und meine todos nur unter der Woche bearbeiten";

                    const plan = await generateWeeklyPlan(
                        combinedEvents,
                        userPromt
                    );



                    setWeeklyPlan(plan);

                } else {
                    console.warn(`Fehler beim Abrufen von Events für Kalender ${calendar.summary}:`, eventsRes.status);
                }
            }

            setEventsByCalendar(eventsResult);
        } catch (err) {
            console.error('Fehler:', err);
            setError('Fehler beim Abrufen der Kalenderdaten.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Google Kalender Übersicht</Text>

            {error && <Text style={{ color: 'red', marginBottom: 16 }}>{error}</Text>}

            <Button
                title={loading ? 'Lade...' : 'Kalender & Termine laden'}
                onPress={fetchCalendarData}
                disabled={loading}
            />

            {/* Anzeige des KI-Wochenplans */}
            {weeklyPlan && (
                <View style={{ marginTop: 32 }}>
                    <WeeklyPlanDisplay plan={weeklyPlan} />
                </View>
            )}

            {/* ... (alle bestehenden Task/Habit/Calendar-Anzeigen wie bisher) */}
        </ScrollView>
    );
}
