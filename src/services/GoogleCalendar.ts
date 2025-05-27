// src/services/googleCalendar.ts

import { refreshAccessToken } from '../components/GoogleAuth';
import { getWeeklyPlan } from './weekplanner';

interface PlanItem {
  title: string;
  description?: string;
  type: 'task' | 'habit' | string;
  startDateTime: string; // ISO string
  endDateTime: string; // ISO string
}

/**
 * Pushes AI-planned tasks and habits to the user’s Google Calendar.
 */
export async function pushPlanToGoogleCalendar(): Promise<void> {
  // 1) retrieve the full weekly plan
  const plan = await getWeeklyPlan();

  // 2) filter only tasks & habits
  const items: PlanItem[] = plan.items.filter(
    (item: PlanItem) => item.type === 'task' || item.type === 'habit',
  );

  // 3) refresh OAuth2 token
  const accessToken = await refreshAccessToken();

  // 4) insert each as a Calendar event
  await Promise.all(
    items.map(async item => {
      const colorId = item.type === 'task' ? '2' : '6';
      const event = {
        summary: item.title,
        description: item.description,
        start: {
          dateTime: item.startDateTime,
          timeZone: 'Europe/Berlin',
        },
        end: {
          dateTime: item.endDateTime,
          timeZone: 'Europe/Berlin',
        },
        colorId,
      };

      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(event),
        },
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(
          `Google Calendar API error: ${err.error?.message || response.statusText}`,
        );
      }
    }),
  );
}
