import { Router } from 'express';
import { getMe, linkPlayer, onboard } from '../controllers/auth.controller.js';
import { requireAuth } from '../lib/auth.js';

export const authRoutes = Router();

authRoutes.get('/me', requireAuth, getMe);
authRoutes.post('/onboarding', requireAuth, onboard);
authRoutes.post('/link', requireAuth, linkPlayer);
