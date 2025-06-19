// src/services/nutritionPlanner/nutritionPlanner.ts

import { OpenAI } from 'openai';
import { NutritionPlanItem } from '../../models/NutritionPlanItem';
import { saveNutritionPlan } from './nutritionPlannerUtils';
import { TextContentBlock } from 'openai/resources/beta/threads/messages';

const openai = new OpenAI({
  apiKey:
    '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',
});

/**
 * Creates a brand-new 7-Day-Plan in a fresh Thread.
 */
export async function generateMealPlan(
  questionnaire: Record<string, any>,
  userPrompt: string,
  calories: number,
  portions: number,
  maxCookingTime: number,
): Promise<{ plan: NutritionPlanItem[]; threadId: string }> {
  console.log('Starting generateMealPlan…');
  const thread = await openai.beta.threads.create();
  console.log('Created thread with id:', thread.id);

  const today = new Date().toISOString().split('T')[0];
  const payloadText =
    'Date: ' +
    today +
    '\nQuestionnaire:\n' +
    JSON.stringify(questionnaire) +
    '\n\nUser prompt:\n' +
    userPrompt +
    `\nCalories: ${calories}` +
    `\nPortions: ${portions}` +
    `\nMax cooking time: ${maxCookingTime}`;

  console.log('Payload prepared:', payloadText);

  await openai.beta.threads.messages.create(thread.id, {
    role: 'user',
    content: [
      {
        type: 'text',
        text: payloadText,
      },
    ],
  });
  console.log('User payload sent.');

  const run = await openai.beta.threads.runs.create(thread.id, {
    assistant_id: 'asst_sWXPp2NDmUVnbHJSL3FVKYgf',
    response_format: { type: 'json_object' },
  });
  console.log('Run started:', run.id);

  let status;
  do {
    status = await openai.beta.threads.runs.retrieve(thread.id, run.id);
    console.log(`Run status: ${status.status}`);
    // wait before polling again

    await new Promise(r => setTimeout(r, 1000));
  } while (status.status !== 'completed');

  console.log('Run completed.');

  const msgs = await openai.beta.threads.messages.list(thread.id);
  const reply = msgs.data.find(m => m.role === 'assistant');
  const textBlock = (reply?.content as TextContentBlock[]).find(
    b => b.type === 'text',
  );
  if (!textBlock) {
    throw new Error('No text response received from assistant.');
  }

  console.log('Raw assistant reply:', textBlock.text.value);

  // parse assistant response and initialize cooked flag to false
  const parsed = JSON.parse(textBlock.text.value.trim()) as {
    meal_plan: NutritionPlanItem[];
  };
  const planWithCooked = parsed.meal_plan.map(item => ({
    ...item,
    cooked: false,
    lastCooked: undefined,
  }));

  // persist the updated plan including cooked flags
  await saveNutritionPlan({ ...parsed, meal_plan: planWithCooked }, thread.id);

  return { plan: planWithCooked, threadId: thread.id };
}

/**
 * Edits selected recipes in an existing Thread.
 */
export async function editMealPlan(
  threadId: string,
  existingPlan: NutritionPlanItem[],
  recipesToEdit: string[],
  editPrompt: string,
): Promise<NutritionPlanItem[]> {
  console.log('Starting editMealPlan…');
  console.log('Using thread id:', threadId);

  console.log('Posting system context message.');
  await openai.beta.threads.messages.create(threadId, {
    role: 'user',
    content: [
      {
        type: 'text',
        text: 'You are the same Nutrition Plan Assistant. Now edit only the selected recipes in the existing meal_plan as per user instructions. Return the full updated meal_plan JSON only.',
      },
    ],
  });
  console.log('System context message sent.');

  const payloadText =
    'Existing meal_plan:\n' +
    JSON.stringify({ meal_plan: existingPlan }) +
    '\n\nRecipes to edit: ' +
    JSON.stringify(recipesToEdit) +
    '\n\nEdit prompt:\n' +
    editPrompt;

  console.log('Payload prepared:', payloadText);

  await openai.beta.threads.messages.create(threadId, {
    role: 'user',
    content: [
      {
        type: 'text',
        text: payloadText,
      },
    ],
  });
  console.log('User edit payload sent.');

  const run = await openai.beta.threads.runs.create(threadId, {
    assistant_id: 'asst_sWXPp2NDmUVnbHJSL3FVKYgf',
    response_format: { type: 'json_object' },
  });
  console.log('Run started:', run.id);

  let status;
  do {
    status = await openai.beta.threads.runs.retrieve(threadId, run.id);
    console.log(`Run status: ${status.status}`);

    await new Promise(r => setTimeout(r, 1000));
  } while (status.status !== 'completed');

  console.log('Run completed.');

  const msgs = await openai.beta.threads.messages.list(threadId);
  const reply = msgs.data.find(m => m.role === 'assistant');
  const textBlock = (reply?.content as TextContentBlock[]).find(
    b => b.type === 'text',
  );
  if (!textBlock) {
    throw new Error('No text response received from assistant.');
  }

  console.log('Raw assistant reply:', textBlock.text.value);

  // parse assistant response and merge cooked state from existing plan
  const parsed = JSON.parse(textBlock.text.value.trim()) as {
    meal_plan: NutritionPlanItem[];
  };
  const updatedPlan = parsed.meal_plan.map(item => {
    const existing = existingPlan.find(
      planItem => planItem.day === item.day && planItem.title === item.title,
    );
    return {
      ...item,
      cooked: existing?.cooked ?? false, // preserve previous cooked state
      lastCooked: existing?.lastCooked,
    };
  });

  // save the updated plan including cooked flags
  await saveNutritionPlan({ ...parsed, meal_plan: updatedPlan }, threadId);

  return updatedPlan;
}
