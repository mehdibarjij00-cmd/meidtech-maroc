import { Router } from 'express';
import multer from 'multer';
import { importPlanning, exportReportsAndExpenses } from '../controllers/excel.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

// Routes réservées à l'ADMIN
router.post('/import', authenticate, requireRole('ADMIN'), upload.single('file'), importPlanning);
router.get('/export', authenticate, requireRole('ADMIN'), exportReportsAndExpenses);

export default router;
