import { generateText } from './llm.service.js';
import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from '../prompts/PlanGenerationPrompt.js';
import { HttpError } from '../utils/http.js';

export function inclusiveDays(deadline, now = new Date()) {
  const day = date => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const end = new Date(deadline);
  const days = Math.round((day(end) - day(now)) / 86400000) + 1;
  if (!Number.isFinite(days) || days < 1 || days > 30)
    throw new HttpError(400, 'Deadline must be today through 29 days from today (UTC).');
  return days;
}
export async function generateStudyPlan(goal, days) {
  return generateText(STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt(goal, days));
}
