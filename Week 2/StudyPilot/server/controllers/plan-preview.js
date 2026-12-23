import { z } from 'zod';
import StudyGoal from '../models/StudyGoal.js';
import StudyPlan from '../models/StudyPlan.js';
import { inclusiveDays, generateStudyPlan } from '../services/planner.service.js';
import { HttpError, requireId, parse, found } from '../utils/http.js';

const previewSchema = z.object({ goalId: z.string() });
const confirmSchema = previewSchema.extend({
  goalVersion: z.string().datetime(), generatedPlan: z.string().trim().min(1).max(50000),
});
export async function previewPlan(req, res) {
  const { goalId } = parse(previewSchema, req.body);
  const goal = found(await StudyGoal.findById(requireId(goalId)), 'Goal');
  const days = inclusiveDays(goal.deadline);
  const generatedPlan = await generateStudyPlan(goal, days);
  if (!generatedPlan || generatedPlan.length > 50000) throw new HttpError(502, 'AI returned an invalid plan.');
  res.json({ goalId, days, availableHours: days * goal.hoursPerDay,
    goalVersion: goal.updatedAt.toISOString(), generatedPlan });
}
export async function confirmPlan(req, res) {
  const { goalId, goalVersion, generatedPlan } = parse(confirmSchema, req.body);
  const goal = found(await StudyGoal.findById(requireId(goalId)), 'Goal');
  if (goal.updatedAt.toISOString() !== goalVersion) throw new HttpError(409, 'Goal changed. Preview again.');
  inclusiveDays(goal.deadline);
  const plan = await StudyPlan.create({ goalId, title: ('AI Study Plan: ' + goal.subject).slice(0, 120),
    generatedPlan, source: 'ai', tasks: [] });
  res.status(201).json(plan);
}
