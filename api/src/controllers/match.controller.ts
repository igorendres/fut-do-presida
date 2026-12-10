import type { Request, Response } from 'express';
import { idParamSchema } from '../schemas/common.js';
import {
  autoBalanceTeamsSchema,
  createMatchSchema,
  finishMatchSchema,
  matchListQuerySchema,
  setMatchTeamsSchema,
  updateMatchSchema,
} from '../schemas/match.schema.js';
import * as matchService from '../services/match.service.js';

export async function listMatches(req: Request, res: Response) {
  const query = matchListQuerySchema.parse(req.query);
  const matches = await matchService.listMatches(query);
  res.json(matches);
}

export async function getMatch(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const match = await matchService.getMatch(id);
  res.json(match);
}

export async function createMatch(req: Request, res: Response) {
  const input = createMatchSchema.parse(req.body);
  const match = await matchService.createMatch(input);
  res.status(201).json(match);
}

export async function updateMatch(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateMatchSchema.parse(req.body);
  const match = await matchService.updateMatch(id, input);
  res.json(match);
}

export async function finishMatch(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = finishMatchSchema.parse(req.body);
  const match = await matchService.finishMatch(id, input);
  res.json(match);
}

export async function setTeams(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = setMatchTeamsSchema.parse(req.body);
  const match = await matchService.setTeams(id, input);
  res.json(match);
}

export async function autoBalanceTeams(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = autoBalanceTeamsSchema.parse(req.body);
  const match = await matchService.autoBalanceTeams(id, input);
  res.json(match);
}

export async function deleteMatch(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await matchService.deleteMatch(id);
  res.status(204).send();
}
