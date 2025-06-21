// src/utils/weekplannerUtils.ts
import { DayPlan } from '../services/weekplanner';
import { saveWeeklyPlan } from '../services/weekplanner';

interface EntryToEdit {
  day: string;
  event: DayPlan;
  originalIndex: number;
}

/**
 * Move an event to a new date within the weekly plan.
 * @param entryToEdit - information about the event to move
 * @param newDate - the new date and time for the event
 * @param weeklyPlan - the current weekly plan mapping dates to events
 * @returns the updated weekly plan
 */
export async function moveEntryInPlan(
  entryToEdit: EntryToEdit,
  newDate: Date,
  weeklyPlan: Record<string, DayPlan[]>,
): Promise<Record<string, DayPlan[]>> {
  const { day: oldDay, event, originalIndex } = entryToEdit;
  // remove the event from its original day
  const oldList = [...(weeklyPlan[oldDay] ?? [])];
  oldList.splice(originalIndex, 1);

  const updatedPlan: Record<string, DayPlan[]> = { ...weeklyPlan };
  if (oldList.length) {
    updatedPlan[oldDay] = oldList;
  } else {
    delete updatedPlan[oldDay];
  }

  // compute the key for the new day
  const dd = String(newDate.getDate()).padStart(2, '0');
  const mm = String(newDate.getMonth() + 1).padStart(2, '0');
  const yyyy = newDate.getFullYear();
  const newDayKey = `${dd}.${mm}.${yyyy}`;

  // insert the moved event with updated start time
  const movedEvent: DayPlan = {
    ...event,
    start: newDate.toISOString(),
  };
  updatedPlan[newDayKey] = [...(updatedPlan[newDayKey] ?? []), movedEvent];

  // persist the changes
  await saveWeeklyPlan(updatedPlan);
  return updatedPlan;
}

/**
 * Delete events from the weekly plan by their instance IDs.
 * @param planWithIds - mapping of dates to events that include instanceId
 * @param idsToDelete - array of instance IDs to remove
 * @returns the updated weekly plan without the deleted events
 */
export function deleteEntriesFromPlan(
  planWithIds: Record<string, any[]>,
  idsToDelete: number[],
): Record<string, DayPlan[]> {
  const newPlan: Record<string, DayPlan[]> = {};
  Object.entries(planWithIds).forEach(([day, events]) => {
    const kept = events
      .filter(ev => !idsToDelete.includes(ev.instanceId))
      .map(ev => {
        const { instanceId, ...rest } = ev;
        return rest as DayPlan;
      });
    if (kept.length) {
      newPlan[day] = kept;
    }
  });
  return newPlan;
}
