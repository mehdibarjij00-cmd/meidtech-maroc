import { Router } from 'express';
import { submitReportAndExpenses } from '../controllers/report.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// Soumettre / Éditer rapport d'intervention et frais
router.post('/:missionId', authenticate, submitReportAndExpenses);

export default router;
