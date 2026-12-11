import type { Express } from 'express';
import { groupRoutes } from './group.routes.js';
import { matchRoutes } from './match.routes.js';
import { playerRoutes } from './player.routes.js';
import { rankingRoutes } from './ranking.routes.js';
import { statsRoutes } from './stats.routes.js';

export function registerRoutes(app: Express) {
  app.use('/api/groups', groupRoutes);
  app.use('/api/players', playerRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/ranking', rankingRoutes);
  app.use('/api/stats', statsRoutes);
}
