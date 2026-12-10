import { Router } from 'express';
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
matchRoutes.post('/', createMatch);
matchRoutes.get('/:id', getMatch);
matchRoutes.patch('/:id', updateMatch);
matchRoutes.patch('/:id/finish', finishMatch);
matchRoutes.get('/:id/votes', getMatchVotes);
matchRoutes.post('/:id/votes', submitMatchVote);
matchRoutes.put('/:id/teams', setTeams);
matchRoutes.post('/:id/teams/auto-balance', autoBalanceTeams);
matchRoutes.delete('/:id', deleteMatch);
