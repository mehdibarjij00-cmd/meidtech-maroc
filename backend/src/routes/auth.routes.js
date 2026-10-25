import { Router } from 'express';
import { register, login, getTechnicians } from '../controllers/auth.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/technicians', authenticate, requireRole('ADMIN'), getTechnicians);

export default router;
