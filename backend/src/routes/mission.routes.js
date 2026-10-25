import { Router } from 'express';
import { getMissions, createMission, getDashboardStats } from '../controllers/mission.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

// Consulter les missions (Admin ou Technicien)
router.get('/', authenticate, getMissions);

// Statistiques pour le Dashboard (Admin)
router.get('/stats', authenticate, requireRole('ADMIN'), getDashboardStats);

// Assigner une nouvelle mission (Admin)
router.post('/', authenticate, requireRole('ADMIN'), createMission);

export default router;
