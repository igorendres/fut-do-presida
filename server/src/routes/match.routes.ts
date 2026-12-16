import { Router } from 'express';
import { requireAdmin } from '../lib/auth.js';
import {
  autoBalanceTeams,
  createMatch,
  deleteMatch,
  finishMatch,
  getMatch,
  listMatches,
  setTeams,
  updateMatch,
} from '../controllers/match.controller.js';
import { getMatchVotes, submitMatchVote } from '../controllers/vote.controller.js';

export const matchRoutes = Router();

matchRoutes.get('/', listMatches);
matchRoutes.post('/', requireAdmin, createMatch);
matchRoutes.get('/:id', getMatch);
matchRoutes.patch('/:id', requireAdmin, updateMatch);
matchRoutes.patch('/:id/finish', requireAdmin, finishMatch);
matchRoutes.get('/:id/votes', getMatchVotes);
matchRoutes.post('/:id/votes', submitMatchVote);
matchRoutes.put('/:id/teams', requireAdmin, setTeams);
matchRoutes.post('/:id/teams/auto-balance', requireAdmin, autoBalanceTeams);
matchRoutes.delete('/:id', requireAdmin, deleteMatch);
