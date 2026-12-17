import { Router } from 'express';
import { optionalAuth, requireAdmin, requireAuth } from '../lib/auth.js';
import {
  autoBalanceTeams,
  createMatch,
  deleteMatch,
  getMatch,
  listMatches,
  listPendingMatches,
  setMatchPresence,
  setTeams,
  updateMatch,
  updateMatchStatus,
} from '../controllers/match.controller.js';
import { getMatchVotes, submitMatchVote } from '../controllers/vote.controller.js';

export const matchRoutes = Router();

// Leitura pública com visor opcional: DRAFT fica oculto para não-Admin.
matchRoutes.get('/', optionalAuth, listMatches);
matchRoutes.get('/pending', optionalAuth, listPendingMatches);
matchRoutes.post('/', requireAdmin, createMatch);
matchRoutes.get('/:id', optionalAuth, getMatch);
matchRoutes.patch('/:id', requireAdmin, updateMatch);
matchRoutes.patch('/:id/status', requireAdmin, updateMatchStatus);
matchRoutes.get('/:id/votes', optionalAuth, getMatchVotes);
matchRoutes.post('/:id/votes', requireAuth, submitMatchVote);
matchRoutes.put('/:id/presence', requireAuth, setMatchPresence);
matchRoutes.put('/:id/teams', requireAdmin, setTeams);
matchRoutes.post('/:id/teams/auto-balance', requireAdmin, autoBalanceTeams);
matchRoutes.delete('/:id', requireAdmin, deleteMatch);
