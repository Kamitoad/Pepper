import React, {useEffect, useState} from 'react'
import {Button, ScrollView, Text, View} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import {getFurthestDueDate} from "../../src/services/Todos";
import {readTask, readHabit} from '../../src/services/Todos';

type UnifiedEvent = {
    source: 'google' | 'task' | 'habit';
    title: string;
    start: Date;
    end?: Date;
    raw?: any; // optional: original Data
}


export default function CalendarPage() {
    const [calendarData, setCalendarData] = useState<any>(null)
    const [accessToken, setAccessToken] = useState<string | null>(null)
    const [eventsByCalendar, setEventsByCalendar] = useState<Record<string, any[]>>({})
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState<boolean>(false)

    const [tasks, setTasks] = useState<any[]>([]);
    const [habits, setHabits] = useState<any[]>([]);

    const [allEvents, setAllEvents] = useState<UnifiedEvent[]>([]);


    useEffect(() => {
        // loads the Access Token from the AsyncStorage, where the GoogleAuth saved it
        const loadToken = async () => {
            try {
                const token = await AsyncStorage.getItem('google_access_token')
                if (!token) {
                    setError('Kein Zugriffstoken gefunden. Bitte zuerst mit Google einloggen.')
                    return
                }
                setAccessToken(token)
            } catch (err) {
                setError('Fehler beim Laden des Zugriffstokens.')
                console.error(err)
            }
        }

        loadToken()
    }, [])

    const fetchCalendarData = async () => {

        const [tasksData, habitsData] = await Promise.all([readTask(), readHabit()]);
        setTasks(tasksData || []);
        setHabits(habitsData || []);


        if (!accessToken) return

        try {
            setLoading(true)


            // gets the google calendar list, of all calendars accociated with the google account of the logged in user
            const calendarRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
                headers: {Authorization: `Bearer ${accessToken}`},
            })

            if (!calendarRes.ok) throw new Error(`Fehler beim Abrufen der Kalender: ${calendarRes.status}`)

            const calendarList = await calendarRes.json()
            setCalendarData(calendarList)

            // sets a range of events that should be requested
            // this range is today - the furthes away due Date of the users todos
            const eventsResult: Record<string, any[]> = {}
            const today = new Date()
            const timeMin = today.toISOString()

            let timeMax: string

            const furthestDate = await getFurthestDueDate()

            if (furthestDate) {
                timeMax = furthestDate.toISOString()
            } else {
                // Fallback: 30 days from now
                const fallback = new Date()
                fallback.setDate(fallback.getDate() + 30)
                timeMax = fallback.toISOString()
            }

            // gets every event in the timerange from every calendar
            for (const calendar of calendarList.items) {
                const eventsUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
                    calendar.id
                )}/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime&maxResults=1000`
                const eventsRes = await fetch(eventsUrl
                    ,
                    {
                        headers: {Authorization: `Bearer ${accessToken}`},
                    }
                )

                if (eventsRes.ok) {
                    const eventsData = await eventsRes.json()
                    const rawEvents = eventsData.items || []

                    // sorts the events from most recent to furthest in the future
                    eventsResult[calendar.id] = rawEvents.sort((a, b) => {
                        const startA = new Date(a.start?.dateTime || a.start?.date).getTime()
                        const startB = new Date(b.start?.dateTime || b.start?.date).getTime()
                        return startA - startB
                    })

                    // 1. maps Google Events
                    const googleEvents: UnifiedEvent[] = Object.values(eventsResult).flat().map(ev => ({
                        source: 'google',
                        title: ev.summary || '(Kein Titel)',
                        start: new Date(ev.start?.dateTime || ev.start?.date),
                        end: ev.end ? new Date(ev.end?.dateTime || ev.end?.date) : undefined,
                        raw: ev,
                    }));

                    // 2. maps Tasks
                    const taskEvents: UnifiedEvent[] = tasksData.map(task => ({
                        source: 'task',
                        title: task.title || '(Kein Titel)',
                        start: new Date(task.dueDate),
                        raw: task,
                    }));

                    // 3. maps Habits
                    const habitEvents: UnifiedEvent[] = habitsData.map(habit => ({
                        source: 'habit',
                        title: habit.title || '(Kein Titel)',
                        start: new Date(habit.dueDate),
                        raw: habit,
                    }));

                    // 4. sorts and mapps all events, google, tasks and habits together into one map
                    const combinedEvents = [...googleEvents, ...taskEvents, ...habitEvents].sort(
                        (a, b) => a.start.getTime() - b.start.getTime()
                    );

                    setAllEvents(combinedEvents);


                    console.log(combinedEvents)

                } else {
                    console.warn(`Fehler beim Abrufen von Events für Kalender ${calendar.summary}:`, eventsRes.status)
                }
            }

            setEventsByCalendar(eventsResult)
        } catch (err) {
            console.error('Fehler:', err)
            setError('Fehler beim Abrufen der Kalenderdaten.')
        } finally {
            setLoading(false)
        }


    }

    return (
        <ScrollView contentContainerStyle={{padding: 16}}>
            <Text style={{fontSize: 20, fontWeight: 'bold', marginBottom: 16}}>Google Kalender Übersicht</Text>

            {error && <Text style={{color: 'red', marginBottom: 16}}>{error}</Text>}

            <Button title={loading ? 'Lade...' : 'Kalender & Termine laden'} onPress={fetchCalendarData}
                    disabled={loading}/>

            {/* Google Kalenderdaten */}
            {calendarData && (
                <View style={{marginTop: 24}}>
                    {calendarData.items?.map((cal: any) => (
                        <View key={cal.id} style={{marginBottom: 24}}>
                            <Text style={{fontSize: 16, fontWeight: 'bold', marginBottom: 4}}>{cal.summary}</Text>
                            <Text style={{color: 'gray', marginBottom: 8}}>{cal.id}</Text>

                            {eventsByCalendar[cal.id]?.length > 0 ? (
                                eventsByCalendar[cal.id].map((event, idx) => (
                                    <View key={idx} style={{paddingLeft: 10, marginBottom: 8}}>
                                        <Text>{event.summary || '(Kein Titel)'}</Text>
                                        <Text style={{fontSize: 12, color: '#555'}}>
                                            {event.start?.dateTime || event.start?.date || 'Kein Datum'} –{' '}
                                            {event.end?.dateTime || event.end?.date || ''}
                                        </Text>
                                    </View>
                                ))
                            ) : (
                                <Text style={{color: '#777'}}>Keine Termine gefunden</Text>
                            )}
                        </View>
                    ))}
                </View>
            )}

            {/* Tasks anzeigen */}
            {tasks.length > 0 && (
                <View style={{marginTop: 24}}>
                    <Text style={{fontSize: 16, fontWeight: 'bold', marginBottom: 8}}>App-Tasks</Text>
                    {tasks.map((task, idx) => (
                        <View key={idx}
                              style={{backgroundColor: '#D0E8FF', padding: 10, borderRadius: 8, marginBottom: 8}}>
                            <Text>{task.title || '(Kein Titel)'}</Text>
                            <Text style={{fontSize: 12, color: '#555'}}>
                                Fällig: {task.dueDate ? new Date(task.dueDate).toLocaleString() : 'Kein Datum'}
                            </Text>
                        </View>
                    ))}
                </View>
            )}

            {/* Habits anzeigen */}
            {habits.length > 0 && (
                <View style={{marginTop: 24}}>
                    <Text style={{fontSize: 16, fontWeight: 'bold', marginBottom: 8}}>App-Habits</Text>
                    {habits.map((habit, idx) => (
                        <View key={idx}
                              style={{backgroundColor: '#FFD0D0', padding: 10, borderRadius: 8, marginBottom: 8}}>
                            <Text>{habit.title || '(Kein Titel)'}</Text>
                            <Text style={{fontSize: 12, color: '#555'}}>
                                Fällig: {habit.dueDate ? new Date(habit.dueDate).toLocaleString() : 'Kein Datum'}
                            </Text>
                        </View>
                    ))}
                </View>
            )}
        </ScrollView>
    )
}
