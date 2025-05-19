import { OpenAI } from 'openai';
import { supabase } from '../utils/supabase';

const openai = new OpenAI({
    apiKey: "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",
});

export async function submitQuestionnaire(
    answers: Record<string,string>,
    questions: { id: string; question: string }[],
    userId: string
): Promise<void> {
    const userAnswersText = Object.entries(answers)
        .map(([qid, ans]) => {
            const qObj = questions.find(q => q.id === qid);
            const text = qObj
                ? qObj.question                      // DER echte Fragetext
                : `(Frage ${qid})`;                 // nur Fallback
            return `${text}\n→ Antwort: ${ans}`;
        })
        .join('\n\n');

    //create thread and run for openAI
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
    if (run.status === 'completed') {
        const messages = await openai.beta.threads.messages.list(run.thread_id);

        //reverse messages array to display messages in the right order
        for (const message of messages.data.reverse()) {
            if (message.role === 'assistant') {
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

// 4) Safe JSON file in supaBase
    const {error} = await supabase
        .from('profiles')
        .update({question_responses: assistantReply})
        .eq('profileId', userId);

    if (error) throw error;
}
