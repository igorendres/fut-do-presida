import { Router } from 'express';
import { getStats } from '../controllers/stats.controller.js';

export const statsRoutes = Router();

statsRoutes.get('/', getStats);
