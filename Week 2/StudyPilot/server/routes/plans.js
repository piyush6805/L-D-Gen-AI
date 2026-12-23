import { Router } from 'express';
import { listPlans, getPlan, createPlan, updatePlan, deletePlan } from '../controllers/plans.js';
import { previewPlan, confirmPlan } from '../controllers/plan-preview.js';
const router = Router();
router.post('/preview', previewPlan);
router.post('/confirm', confirmPlan);
router.route('/').get(listPlans).post(createPlan);
router.route('/:id').get(getPlan).patch(updatePlan).delete(deletePlan);
export default router;
