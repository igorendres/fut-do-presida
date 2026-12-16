import type { Request, Response } from 'express';
import { idParamSchema } from '../schemas/common.js';
import {
  createPlayerSchema,
  playerQuerySchema,
  updatePlayerProfileSchema,
  updatePlayerSchema,
} from '../schemas/player.schema.js';
import * as playerService from '../services/player.service.js';
import * as avatarService from '../services/avatar.service.js';

export async function listPlayers(req: Request, res: Response) {
  const query = playerQuerySchema.parse(req.query);
  const players = await playerService.listPlayers(query);
  res.json(players);
}

export async function getPlayer(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const player = await playerService.getPlayer(id);
  res.json(player);
}

export async function createPlayer(req: Request, res: Response) {
  const input = createPlayerSchema.parse(req.body);
  const player = await playerService.createPlayer(input);
  res.status(201).json(player);
}

export async function updatePlayer(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updatePlayerSchema.parse(req.body);
  const player = await playerService.updatePlayer(id, input);
  res.json(player);
}

export async function updatePlayerProfile(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updatePlayerProfileSchema.parse(req.body);
  const player = await playerService.updatePlayerProfile(id, input);
  res.json(player);
}

export async function deletePlayer(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await playerService.deletePlayer(id);
  res.status(204).send();
}

export async function uploadPlayerAvatar(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const player = await avatarService.uploadPlayerAvatar(id, req.file);
  res.json(player);
}
