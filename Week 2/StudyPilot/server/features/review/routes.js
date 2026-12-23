import { Router } from 'express';
import { z } from 'zod';
import { Rubric, Submission, Review } from './models.js';
import { REVIEW_PROMPT } from './prompts.js';
import { generateText } from '../../services/llm.service.js';
import { parse, requireId, found, HttpError } from '../../utils/http.js';
const text = max => z.string().trim().min(1).max(max);
const rubricSchema = z.object({ title: text(120), criteria: z.array(z.object({
  name: text(120), description: text(2000),
})).min(1).max(30), assignmentInstructions: text(10000) });
const submissionSchema = z.object({ rubricId: z.string(), projectName: text(120), summary: text(15000),
  codeExcerpt: z.string().max(25000).optional() });
const router = Router();
router.post('/rubrics', async (req, res) => res.status(201).json(await Rubric.create(parse(rubricSchema, req.body))));
router.get('/rubrics', async (req, res) => res.json(await Rubric.find().sort({ createdAt: -1 })));
router.post('/submissions', async (req, res) => {
  const data = parse(submissionSchema, req.body);
  found(await Rubric.findById(requireId(data.rubricId)), 'Rubric');
  res.status(201).json(await Submission.create(data));
});
router.get('/submissions', async (req, res) => res.json(await Submission.find().sort({ createdAt: -1 })));
async function submission(id) { return found(await Submission.findById(requireId(id)), 'Submission'); }
router.post('/submissions/:id/reviews', async (req, res) => {
  const s = await submission(req.params.id);
  const rubric = found(await Rubric.findById(s.rubricId), 'Rubric');
  const draftFeedback = await generateText(REVIEW_PROMPT, { rubric: rubric.toObject(), submission: s.toObject() });
  if (!draftFeedback || draftFeedback.length > 50000) throw new HttpError(502, 'Invalid AI response.');
  res.status(201).json(await Review.create({ submissionId: s._id, draftFeedback, status: 'draft' }));
});
router.patch('/reviews/:id/approve', async (req, res) => {
  const { finalFeedback } = parse(z.object({ finalFeedback: text(50000) }), req.body);
  const id = requireId(req.params.id);
  const existing = found(await Review.findById(id), 'Review');
  found(await Submission.findById(existing.submissionId), 'Submission');
  const review = await Review.findOneAndUpdate({ _id: id, status: 'draft' },
    { status: 'approved', finalFeedback }, { returnDocument: 'after', runValidators: true });
  if (!review) throw new HttpError(409, 'Review already approved.');
  try {
    await Submission.updateOne({ _id: review.submissionId }, { status: 'reviewed' });
  } catch (error) {
    await Review.updateOne({ _id: id, status: 'approved' }, { $set: { status: 'draft' }, $unset: { finalFeedback: 1 } });
    throw error;
  }
  res.json(review);
});
router.get('/submissions/:id/reviews', async (req, res) => {
  const s = await submission(req.params.id);
  res.json(await Review.find({ submissionId: s._id }).sort({ createdAt: -1 }));
});
export default router;
