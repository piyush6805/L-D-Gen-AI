import { Router } from 'express';
import { z } from 'zod';
import { InterviewProfile, PracticeSet, AnswerReview } from './models.js';
import { QUESTION_PROMPT, EVALUATION_PROMPT } from './prompts.js';
import { generateText } from '../../services/llm.service.js';
import { parse, requireId, found, HttpError } from '../../utils/http.js';

const text = max => z.string().trim().min(1).max(max);
const profileSchema = z.object({ role: text(120), experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  topics: z.array(text(120)).min(1).max(30) });
const router = Router();
async function profile(id) { return found(await InterviewProfile.findById(requireId(id)), 'Profile'); }
async function aiText(prompt, data) {
  const result = await generateText(prompt, data);
  if (!result || result.length > 50000) throw new HttpError(502, 'Invalid AI response.');
  return result;
}
router.post('/profiles', async (req, res) => res.status(201).json(await InterviewProfile.create(parse(profileSchema, req.body))));
router.get('/profiles', async (req, res) => res.json(await InterviewProfile.find().sort({ createdAt: -1 })));
router.post('/practice/generate', async (req, res) => {
  const { profileId, questionCount } = parse(z.object({ profileId: z.string(), questionCount: z.number().int().min(1).max(10) }), req.body);
  const p = await profile(profileId);
  const questionsText = await aiText(QUESTION_PROMPT, { profile: p.toObject(), questionCount });
  res.status(201).json(await PracticeSet.create({ profileId, questionsText }));
});
router.post('/practice/review', async (req, res) => {
  const { profileId, question, answer } = parse(z.object({ profileId: z.string(), question: text(5000), answer: text(15000) }), req.body);
  const p = await profile(profileId);
  const feedback = await aiText(EVALUATION_PROMPT, { profile: p.toObject(), question, answer });
  res.status(201).json(await AnswerReview.create({ profileId, question, answer, feedback }));
});
router.get('/profiles/:id/reviews', async (req, res) => {
  const p = await profile(req.params.id);
  res.json(await AnswerReview.find({ profileId: p._id }).sort({ createdAt: -1 }));
});
export default router;
