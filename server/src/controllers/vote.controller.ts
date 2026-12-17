import type { Request, Response } from 'express';
import { getViewer } from '../lib/auth.js';
import { idParamSchema } from '../schemas/common.js';
import { submitVoteSchema } from '../schemas/match-vote.schema.js';
import * as voteService from '../services/vote.service.js';

export async function getMatchVotes(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const viewer = await getViewer(req);
  const votes = await voteService.getVotes(id, viewer);
  res.json(votes);
}

export async function submitMatchVote(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = submitVoteSchema.parse(req.body);
  const viewer = await getViewer(req);
  const votes = await voteService.submitVote(id, input, viewer);
  res.status(201).json(votes);
}
