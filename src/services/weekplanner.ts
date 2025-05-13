import {OpenAI} from 'openai';
import {unifiedEvent} from '../models/unifiedEvent';
import {supabase} from "../utils/supabase";

export type DayPlan = { title: string; start: string; duration: string };
export type WeeklyPlan = Record<string, DayPlan[]>;

const openai = new OpenAI({
    apiKey: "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",
});

let threadId: string;

function formatEvents(events: unifiedEvent[]) {
    return events.map(e => {
        const base: any = {
            type: e.source,
            title: e.title,
            start: e.start.toISOString(),
        };
        if (e.end) {
            base.end = e.end.toISOString();
        }

        if (e.source === 'task' || e.source === 'habit') {
            if (e.raw?.dueDate) base.due = e.raw.dueDate;
            if (e.raw?.duration) base.dur = e.raw.duration;
            if (e.raw?.priority) base.priority = e.raw.priority;
            if (e.raw?.repeatType) base.repeatType = e.raw.repeatType;
            if (e.raw?.interval != null) base.interval = e.raw.interval;
            if (e.raw?.startDate) {
                const parsedStart = new Date(e.raw?.startDate);
                const now = new Date();
                base.intervalStartDate = parsedStart < now
                    ? now.toISOString()
                    : e.raw?.startDate;
            }
            if (e.raw?.endDate) base.intervalEndDate = e.raw.endDate;
        }

        return base;
    });
}
export async function generateWeeklyPlan(
    allEvents: unifiedEvent[],
    userPrompt: string
): Promise<WeeklyPlan> {
    console.log('🟡 Starting generateWeeklyPlan…');
    const thread = await openai.beta.threads.create();

    console.log(thread.id);


    await openai.beta.threads.messages.create(thread.id, {
        role: 'user',
        content: [{
            type: 'text',
            text:
                "Hier alle Einträge:\n" +
                JSON.stringify(formatEvents(allEvents), null, 0) +
                "\n\nNutzerwunsch:\n" + userPrompt
        }]
    });
    console.log(formatEvents(allEvents));
    console.log('📩 Payload sent.');


    const run = await openai.beta.threads.runs.create(thread.id, {
        assistant_id: 'asst_g0eOh5lKLIQZzxiI39v5DwMb',
        response_format: {type: 'json_object'},
    });
    console.log('⚙️ Run started:', run.id);

    let status;
    do {
        status = await openai.beta.threads.runs.retrieve(thread.id, run.id);
        console.log(`⏳ Status: ${status.status}`);
        await new Promise(r => setTimeout(r, 1000));
    } while (!['completed', 'failed', 'cancelled'].includes(status.status));

    if (status.status !== 'completed')
        throw new Error(`Run failed: ${status.status}`);

    console.log('✅ Run completed.');
    saveThreadId(thread.id);



    const msgs = await openai.beta.threads.messages.list(thread.id);
    const reply = msgs.data.find(m => m.role === 'assistant');
    if (!reply?.content?.length)
        throw new Error('Keine Antwort erhalten.');

    console.log('💬 Raw Assistant-Reply:', JSON.stringify(reply, null, 2));

    const jsonBlk = reply.content.find(b => b.type === 'json');
    let raw: any;
    if (jsonBlk) {
        raw = jsonBlk.json;
    } else {
        const txt = reply.content.find(b => b.type === 'text')!.text.value;
        raw = JSON.parse(txt.trim());
    }
    if (Array.isArray(raw.schedule)) {
        const plan: WeeklyPlan = {};
        for (const ev of raw.schedule) {
            const sd = new Date(ev.start);
            const dd = String(sd.getDate()).padStart(2, '0');
            const mm = String(sd.getMonth() + 1).padStart(2, '0');
            const yyyy = sd.getFullYear();
            const key = `${dd}.${mm}.${yyyy}`;


            const start = ev.start;

            const diffMin = Math.round((new Date(ev.end).getTime() - sd.getTime()) / 60000);
            const dur = diffMin % 60 === 0
                ? `${diffMin / 60}h`
                : diffMin > 60
                    ? `${Math.floor(diffMin / 60)}h ${diffMin % 60}min`
                    : `${diffMin}min`;

            const item: DayPlan = {title: ev.title, start, duration: dur};
            (plan[key] ??= []).push(item);
        }
        return plan;
    }

    return raw as WeeklyPlan;
}

function scheduleArrayToPlan(schedule: any[]): WeeklyPlan {
    const plan: WeeklyPlan = {}
    for (const ev of schedule) {
        const sd = new Date(ev.start)
        const dd = String(sd.getDate()).padStart(2, '0')
        const mm = String(sd.getMonth() + 1).padStart(2, '0')
        const yyyy = sd.getFullYear()
        const key = `${dd}.${mm}.${yyyy}`

        const diffMin = Math.round((new Date(ev.end).getTime() - sd.getTime()) / 60000)
        const dur =
            diffMin % 60 === 0
                ? `${diffMin / 60}h`
                : diffMin > 60
                    ? `${Math.floor(diffMin / 60)}h ${diffMin % 60}min`
                    : `${diffMin}min`

        const item: DayPlan = { title: ev.title, start: ev.start, duration: dur }
        ;(plan[key] ??= []).push(item)
    }
    return plan
}

export async function editWeeklyPlan(
    editPrompt: string
): Promise<WeeklyPlan> {
    threadId = await getThreadId();
    console.log('✏️ editWeeklyPlan:', threadId, editPrompt)

    // 1) Prompt ins bestehende Thread posten
    await openai.beta.threads.messages.create(threadId, {
        role: 'user',
        content: [
            {
                type: 'text',
                text:
                    'Bitte passe den Wochenplan an gemäß folgendem Nutzerwunsch. Beachte dabei weiterhin alle vorherigen Prompts vom Nutzer eingegangen sind und vorallem auch auf deine System Inscructions!:\n' +
                    editPrompt,
            },
        ],
    })


    const run = await openai.beta.threads.runs.create(threadId, {
        assistant_id: 'asst_g0eOh5lKLIQZzxiI39v5DwMb',
        response_format: { type: 'json_object' },
    })


    let status
    do {
        status = await openai.beta.threads.runs.retrieve(threadId, run.id)
        console.log('⏳ Status:', status.status)
        await new Promise(r => setTimeout(r, 1000))
    } while (!['completed', 'failed', 'cancelled'].includes(status.status))

    if (status.status !== 'completed') {
        throw new Error(`Run failed: ${status.status}`)
    }

    const msgs = await openai.beta.threads.messages.list(threadId)
    const reply = msgs.data.find(m => m.role === 'assistant')
    if (!reply?.content?.length) {
        throw new Error('Keine Antwort erhalten.')
    }

    const jsonBlk = reply.content.find(b => b.type === 'json')
    const raw = jsonBlk
        ? jsonBlk.json
        : JSON.parse(reply.content.find(b => b.type === 'text')!.text.value.trim())

    // 5) In WeeklyPlan umwandeln
    return Array.isArray(raw.schedule) ? scheduleArrayToPlan(raw.schedule) : (raw as WeeklyPlan)
}

export async function saveThreadId(threadId: string): Promise<void> {
    const {
        data: {user},
        error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert – konnte User nicht ermitteln.');
    }

    const {error: updateError} = await supabase
        .from('profiles')
        .update({threadId})
        .eq('profileId', user.id);

    if (updateError) {
        console.error('Fehler beim Speichern des ThreadIds in Supabase:', updateError);
        throw updateError;
    } else {

    }
}

export async function getThreadId(): Promise<any> {
    const {
        data: {user},
        error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
        throw new Error('Nicht authentifiziert – konnte User nicht ermitteln.');
    }

    const {data, error} = await supabase
        .from('profiles')
        .select('threadId')
        .eq('profileId', user.id)
        .single();

    if (error) {
        console.error('Fehler beim Laden des Wochenplans:', error);
        throw error;
    }

    return data.threadId;
}

export async function saveWeeklyPlan(weeklyPlan: WeeklyPlan): Promise<void> {
    // 1) Aktuellen User abrufen
    const {
        data: {user},
        error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
        throw new Error('Nicht authentifiziert – konnte User nicht ermitteln.');
    }


    const {error: updateError} = await supabase
        .from('profiles')
        .update({weeklyPlan})
        .eq('profileId', user.id);

    if (updateError) {
        console.error('Fehler beim Speichern des Wochenplans in Supabase:', updateError);
        throw updateError;
    } else {

    }
}

export async function getWeeklyPlan(): Promise<any> {
    const {
        data: {user},
        error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
        throw new Error('Nicht authentifiziert – konnte User nicht ermitteln.');
    }

    const {data, error} = await supabase
        .from('profiles')
        .select('weeklyPlan')
        .eq('profileId', user.id)
        .single();

    if (error) {
        console.error('Fehler beim Laden des Wochenplans:', error);
        throw error;
    }

    return data.weeklyPlan;
}


