import type { Request, Response } from 'express';
import { getAuthUser } from '../lib/auth.js';
import { linkPlayerSchema, onboardingSchema } from '../schemas/auth.schema.js';
import * as authService from '../services/auth.service.js';

export async function getMe(req: Request, res: Response) {
  const auth = getAuthUser(req);
  res.json(await authService.getMe(auth.email));
}

export async function onboard(req: Request, res: Response) {
  const auth = getAuthUser(req);
  const input = onboardingSchema.parse(req.body);
  const player = await authService.onboard(auth.email, input);
  res.status(201).json(player);
}

export async function linkPlayer(req: Request, res: Response) {
  const auth = getAuthUser(req);
  const input = linkPlayerSchema.parse(req.body);
  const player = await authService.linkPlayer(auth.email, input.playerId);
  res.json(player);
}
