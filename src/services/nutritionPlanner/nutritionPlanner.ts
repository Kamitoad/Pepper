import { OpenAI } from 'openai';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';
import { saveNutritionPlan } from './nutritionPlannerUtils';
import { TextContentBlock } from 'openai/resources/beta/threads/messages';

const openai = new OpenAI({
  apiKey:
    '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',
});

export async function generateMealPlan(
  questionnaire: Record<string, any>,
  userPrompt: string,
  calories: number,
  portions: number,
  maxCookingTime: number,
): Promise<NutritionPlanItem[]> {
  console.log('Starting generateMealPlan…');

  const thread = await openai.beta.threads.create();
  console.log(`Thread ID: ${thread.id}`);

  const today = new Date().toISOString().split('T')[0];

  // Construct the payload by stringifying questionnaire and user prompt
  await openai.beta.threads.messages.create(thread.id, {
    role: 'user',
    content: [
      {
        type: 'text',
        text:
          'Date: ' +
          today +
          '\\n' +
          'Questionnaire data:\n' +
          JSON.stringify(questionnaire, null, 0) +
          '\n\nUser prompt:\n' +
          userPrompt +
          '\nAmount of Calories:' +
          calories +
          '\n\namount of portions:\n" ' +
          portions +
          '\n\nMaximum Cooking time:\n" ' +
          maxCookingTime,
      },
    ],
  });
  console.log('Payload sent to OpenAI.');

  const run = await openai.beta.threads.runs.create(thread.id, {
    assistant_id: 'asst_sWXPp2NDmUVnbHJSL3FVKYgf',
    response_format: { type: 'json_object' },
  });
  console.log(`Run started: ${run.id}`);

  let status;
  do {
    status = await openai.beta.threads.runs.retrieve(thread.id, run.id);
    console.log(`Status: ${status.status}`);
    await new Promise(r => setTimeout(r, 1000));
  } while (!['completed', 'failed', 'cancelled'].includes(status.status));

  if (status.status !== 'completed') {
    throw new Error(`Run failed: ${status.status}`);
  }
  console.log('Run completed.');

  const msgs = await openai.beta.threads.messages.list(thread.id);
  const reply = msgs.data.find(m => m.role === 'assistant');
  if (!reply?.content?.length) {
    throw new Error('No assistant reply received.');
  }

  console.log('Raw Assistant-Reply:', JSON.stringify(reply, null, 2));

  const textBlock = reply.content.find(
    (b): b is TextContentBlock => b.type === 'text',
  );

  if (!textBlock) {
    throw new Error('No text content found in assistant reply.');
  }

  let raw: any;
  try {
    raw = JSON.parse(textBlock.text.value.trim());
  } catch (err) {
    throw new Error('Invalid JSON in assistant reply');
  }

  // Expect raw to be an object with a "meal_plan" array
  if (!Array.isArray(raw.meal_plan)) {
    throw new Error('Invalid response format from assistant.');
  }

  // Save the entire returned object under "nutrition_plan" in profiles table
  try {
    await saveNutritionPlan(raw, thread.id);
    console.log('Nutrition plan saved to database.');
  } catch (error) {
    console.error('Failed to save nutrition plan:', error);
  }

  return raw.meal_plan as NutritionPlanItem[];
}
