// weekplanner.ts
import {OpenAI} from 'openai';
import {unifiedEvent} from '../models/unifiedEvent';

const openai = new OpenAI({
    apiKey: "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",
});

// Events für die KI vorbereiten
function formatEvents(events: unifiedEvent[]) {
    return events.map(event => {
        const base = {
            type: event.source,
            title: event.title,
            start: event.start.toISOString(),
        };

        if (event.end) base['end'] = event.end.toISOString();
        if (event.source === 'task' || event.source === 'habit') {
            base['due'] = event.raw?.dueDate;
            base['dur'] = event.raw?.duration || '30min';
        }

        return base;
    });
}


export async function generateWeeklyPlan(
    allEvents: unifiedEvent[],
    userPrompt: string
): Promise<string> {
    try {
        const assistantId = 'asst_g0eOh5lKLIQZzxiI39v5DwMb';
        const thread = await openai.beta.threads.create();

        // ✅ FIXED: text: { value: ... }
        await openai.beta.threads.messages.create(thread.id, {
            role: 'user',
            content: [
                {
                    type: 'text',
                    text:
                        "Plane alle Tasks und Habits so, dass sie innerhalb ihres DueDates erledigt werden – ohne Überschneidungen mit bestehenden Kalenderterminen. " +
                        "Erledige die Todos so früh wie möglich und beachte dabei auch den Nutzerwunsch. " +
                        "Gib zusätzlich alle vorhandenen Google-Kalendertermine für heute und die nächsten 6 Tage aus (insgesamt 7 Tage ab heute). " +
                        "Ignoriere Kalenderwochen-Einträge. Plane nur innerhalb dieses Zeitraums. " +
                        "Aufgaben aus der App (Tasks & Habits) müssen unbedingt enthalten sein. " +
                        "Gib ausschließlich ein JSON-Objekt zurück, bei dem jeder Schlüssel ein Datum im Format 'dd.mm.yyyy' ist, z. B.:\n" +
                        "{ \"08.05.2025\": [ { \"title\": \"Task A\", \"start\": \"10:00\", \"duration\": \"1h\" } ] }\n\n" +
                        "Hier sind alle bekannten Einträge:\n" +
                        JSON.stringify(formatEvents(allEvents), null, 0) + "\n\n" +
                        "Nutzerwunsch:\n" + userPrompt
                }
            ]
        });


        const run = await openai.beta.threads.runs.create(thread.id, {
            assistant_id: assistantId,
            response_format: {
                type: 'json_object'
            }
        });

        let runStatus;
        do {
            runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
            await new Promise(r => setTimeout(r, 1000));
        } while (
            runStatus.status !== 'completed' &&
            runStatus.status !== 'failed' &&
            runStatus.status !== 'cancelled'
            );

        if (runStatus.status !== 'completed') {
            throw new Error(`KI-Run fehlgeschlagen: ${runStatus.status}`);
        }

        const messages = await openai.beta.threads.messages.list(thread.id);
        const reply = messages.data.find(m => m.role === 'assistant');

        console.log('DEBUG REPLY:', JSON.stringify(reply, null, 2));

        if (!reply || !reply.content || !reply.content.length) {
            throw new Error('Keine Antwort erhalten.');
        }

        // Versuche zuerst JSON-Block
        const jsonBlock = reply.content.find(
            (block): block is { type: 'json'; json: any } => block.type === 'json'
        );

        if (jsonBlock) {
            return jsonBlock.json;
        }

// Fallback: versuche JSON aus Text zu parsen
        const textBlock = reply.content.find(
            (block): block is { type: 'text'; text: { value: string } } => block.type === 'text'
        );

        if (textBlock) {
            try {
                const parsed = JSON.parse(textBlock.text.value);
                return parsed;
            } catch (err) {
                console.warn('Textblock war da, aber kein gültiges JSON:', textBlock.text.value);
                throw new Error('Text-Parsing fehlgeschlagen.');
            }
        }

        throw new Error('Keine gültige Antwort erhalten.');



    } catch (err) {
        console.error('Fehler beim Generieren des Wochenplans:', err);
        throw new Error('Planung fehlgeschlagen.');
    }
}
