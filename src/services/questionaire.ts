import { OpenAI } from 'openai';
import { supabase } from '../utils/supabase';
import type { TextContentBlock } from 'openai/resources/beta/threads/messages';

import Constants from 'expo-constants';

// aus app.config.js → extra
const OPENAI_API_KEY = Constants.expoConfig?.extra?.OPENAI_API_KEY as string;

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});


export async function submitQuestionnaire(
  answers: Record<string, string>,
  questions: { id: string; question: string }[],
  userId: string,
): Promise<void> {
  const userAnswersText = Object.entries(answers)
    .map(([qid, ans]) => {
      const qObj = questions.find(q => q.id === qid);
      const text = qObj
        ? qObj.question // DER echte Fragetext
        : `(Frage ${qid})`; // nur Fallback
      return `${text}\n→ Antwort: ${ans}`;
    })
    .join('\n\n');

  //create thread and run for openAI
  const thread = await openai.beta.threads.create();
  const run = await openai.beta.threads.runs.createAndPoll(thread.id, {
    assistant_id: 'asst_iY2bKK9e7r3aHiYfHH3D7ruA',
    additional_messages: [{ role: 'user', content: userAnswersText }],
  });
  let assistantReply = '';
  if (run.status === 'completed') {
    const messages = await openai.beta.threads.messages.list(run.thread_id);

    //reverse messages array to display messages in the right order
    for (const message of messages.data.reverse()) {
      if (message.role === 'assistant') {
        const textBlock = message.content.find(
          (block): block is TextContentBlock => block.type === 'text',
        );

        if (textBlock) {
          assistantReply = textBlock.text.value;
          break;
        }
      }
    }

    if (!assistantReply) {
      throw new Error('Keine assistant-Antwort im Thread gefunden');
    }
  } else {
    throw new Error(`Run nicht completed, Status=${run.status}`);
  }

  // 4) Safe JSON file in supaBase
  const { error } = await supabase
    .from('profiles')
    .update({ question_responses: assistantReply })
    .eq('profile_id', userId);

  if (error) throw error;
}
