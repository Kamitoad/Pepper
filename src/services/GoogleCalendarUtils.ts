// src/services/googleCalendar.ts

import { getCalendarAccessToken } from '../components/GoogleAuth';
import { getWeeklyPlan } from './weekplanner';

interface RawPlanEntry {
    title: string;
    description?: string;
    type: 'task' | 'habit' | string;
    start: string;
    duration: string;
    [key: string]: any;
}

interface PlanItem {
    title: string;
    description?: string;
    type: 'task' | 'habit';
    startDateTime: string;
    endDateTime: string;
}

export async function pushPlanToGoogleCalendar(): Promise<void> {
    // 1) get weekly plan
    const plan = await getWeeklyPlan();
    console.log('Raw plan:', plan);

    // 2) extract raw entries
    let rawEntries: RawPlanEntry[];
    if (Array.isArray((plan as any).items)) {
        console.log('Plan is array under items');
        rawEntries = (plan as any).items;
    } else {
        console.log('Plan is object, values flattened');
        rawEntries = (Object.values(plan) as RawPlanEntry[][]).flat();
    }
    console.log('All raw entries:', rawEntries);

    // 3) filter tasks & habits
    const appEntries = rawEntries.filter(
        entry => entry.type === 'task' || entry.type === 'habit',
    );
    console.log('Filtered tasks & habits:', appEntries);

    // 4) normalize items
    const items: PlanItem[] = appEntries.map(entry => {
        const hoursMatch = entry.duration.match(/(\d+)h/);
        const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
        const startDate = new Date(entry.start);
        const endDate = new Date(startDate);
        endDate.setHours(endDate.getHours() + hours);
        return {
            title: entry.title,
            description: entry.description,
            type: entry.type as 'task' | 'habit',
            startDateTime: startDate.toISOString(),
            endDateTime: endDate.toISOString(),
        };
    });
    console.log('Items to insert:', items);

    // 5) get Calendar access token
    const accessToken = await getCalendarAccessToken();

    // 6) delete old events
    const now = new Date().toISOString();
    const weekAheadDate = new Date();
    weekAheadDate.setDate(new Date().getDate() + 7);
    const timeMax = weekAheadDate.toISOString();

    const params = new URLSearchParams({
        timeMin: now,
        timeMax,
        singleEvents: 'true',
        privateExtendedProperty: 'app=myAppTasksHabits',
    });
    const listUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`;
    console.log('Listing existing events at:', listUrl);

    let existingItems: any[] = [];
    try {
        const listResponse = await fetch(listUrl, {
            method: 'GET',
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const listBody = await listResponse.json();
        existingItems = listBody.items || [];
        console.log('Found existing app events:', existingItems.length, existingItems.map(e => e.id));
    } catch (err) {
        console.error('Error listing existing events:', err);
    }

    await Promise.all(
        existingItems.map(event =>
            fetch(
                `https://www.googleapis.com/calendar/v3/calendars/primary/events/${event.id}`,
                { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } },
            ).then(res =>
                console.log(`Deleted event ${event.id}:`, res.ok),
            ),
        ),
    );

    // 7) insert new events
    for (const item of items) {
        console.log('Inserting item:', item);
        const colorId = item.type === 'task' ? '2' : '6';
        const eventBody = {
            summary: item.title,
            description: item.description,
            start: { dateTime: item.startDateTime, timeZone: 'Europe/Berlin' },
            end: { dateTime: item.endDateTime, timeZone: 'Europe/Berlin' },
            colorId,
            extendedProperties: { private: { app: 'myAppTasksHabits', type: item.type } },
        };

        try {
            const response = await fetch(
                'https://www.googleapis.com/calendar/v3/calendars/primary/events',
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(eventBody),
                },
            );
            const body = await response.json();
            if (!response.ok) {
                console.error('Insert failed for', item.type, item.title, body.error || body);
            } else {
                console.log('Inserted event:', body.id, item.type);
            }
        } catch (err) {
            console.error('Error inserting event:', item, err);
        }
    }
}

/**
 * Deletes all app-created tasks and habits from Google Calendar
 * from now until one week ahead.
 */
export async function deletePlanFromGoogleCalendar(): Promise<void> {
    // get Calendar access token
    const accessToken = await getCalendarAccessToken();

    // define time window
    const now = new Date().toISOString();
    const weekAhead = new Date();
    weekAhead.setDate(new Date().getDate() + 7);
    const timeMax = weekAhead.toISOString();

    // build query params
    const params = new URLSearchParams({
        timeMin: now,
        timeMax,
        singleEvents: 'true',
        privateExtendedProperty: 'app=myAppTasksHabits',
    });
    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`;

    // fetch existing events
    const listResponse = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!listResponse.ok) {
        const err = await listResponse.json();
        throw new Error(`Failed to list events for deletion: ${err.error?.message || listResponse.statusText}`);
    }
    const { items = [] } = await listResponse.json();

    // delete each event
    await Promise.all(
        items.map(event =>
            fetch(
                `https://www.googleapis.com/calendar/v3/calendars/primary/events/${event.id}`,
                {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${accessToken}` },
                },
            ),
        ),
    );
}