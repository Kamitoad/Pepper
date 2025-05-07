import { OpenAI } from 'openai';
import { supabase } from '../utils/supabase';
import {Question} from "../models/question";

const openai = new OpenAI({
    apiKey: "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",
});

export async function submitQuestionnaire(
    answers: Record<string,string>,
    questions: { id: string; question: string }[],
    userId: string
): Promise<void> {
    // 1) Prompt aus den Antworten bauen
    // 1) Prompt aus den Antworten _und_ Fragentexten bauen
    const userAnswersText = Object.entries(answers)
        .map(([qid, ans]) => {
            const qObj = questions.find(q => q.id === qid);
            const text = qObj
                ? qObj.question                      // DER echte Fragetext
                : `(Frage ${qid})`;                 // nur Fallback
            return `${text}\n→ Antwort: ${ans}`;
        })
        .join('\n\n');

    console.log(questions);
    console.log(userAnswersText);

    const thread = await openai.beta.threads.create();

    const run = await openai.beta.threads.runs.createAndPoll(
        thread.id,
        {
            assistant_id: "asst_iY2bKK9e7r3aHiYfHH3D7ruA",
            additional_messages: [
                {role: "user", content: userAnswersText},
            ]
        }
    );
    let assistantReply = '';

// 1) Stelle sicher, dass der Run abgeschlossen ist
    if (run.status === 'completed') {
        // 2) Liste alle Nachrichten im Thread
        const messages = await openai.beta.threads.messages.list(run.thread_id);

        // 3) Suche in umgekehrter Reihenfolge nach der ersten assistant-Nachricht
        for (const message of messages.data.reverse()) {
            if (message.role === 'assistant') {
                // In der neuen Assistants-API steckt der Fließtext hier:
                // message.content ist ein Array, für Text-Nachrichten:
                //   content[0].text.value
                assistantReply = message.content[0].text.value;
                break;
            }
        }

        if (!assistantReply) {
            throw new Error('Keine assistant-Antwort im Thread gefunden');
        }
    } else {
        throw new Error(`Run nicht completed, Status=${run.status}`);
    }

// 4) Jetzt kannst du die fertige Antwort speichern
    const {error} = await supabase
        .from('profiles')
        .update({question_responses: assistantReply})
        .eq('profileId', userId);

    if (error) throw error;
}
