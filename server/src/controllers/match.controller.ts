import type { Request, Response } from 'express';
import { getViewer } from '../lib/auth.js';
import { idParamSchema } from '../schemas/common.js';
import {
  autoBalanceTeamsSchema,
  createMatchSchema,
  matchListQuerySchema,
  setMatchPresenceSchema,
  setMatchTeamsSchema,
  transitionMatchSchema,
  updateMatchSchema,
} from '../schemas/match.schema.js';
import * as matchService from '../services/match.service.js';

export async function listMatches(req: Request, res: Response) {
  const query = matchListQuerySchema.parse(req.query);
  const viewer = await getViewer(req);
  const matches = await matchService.listMatches(query, viewer);
  res.json(matches);
}

// Pendências do espectador (banner da tela principal).
export async function listPendingMatches(req: Request, res: Response) {
  const viewer = await getViewer(req);
  const matches = await matchService.listPendingSubmissions(viewer);
  res.json(matches);
}

export async function getMatch(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const viewer = await getViewer(req);
  const match = await matchService.getMatch(id, viewer);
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

export async function updateMatchStatus(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = transitionMatchSchema.parse(req.body);
  const match = await matchService.transitionMatch(id, input);
  res.json(match);
}

export async function setMatchPresence(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = setMatchPresenceSchema.parse(req.body);
  const match = await matchService.setPresence(id, input);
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
