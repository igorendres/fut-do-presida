import type { Request, Response } from 'express';
import { idParamSchema } from '../schemas/common.js';
import { updateGroupBadgesSchema } from '../schemas/badge.schema.js';
import * as badgeService from '../services/badge.service.js';

function requesterPlayerId(req: Request): string | undefined {
  return req.header('x-player-id') ?? undefined;
}

export async function listGroupBadges(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const badges = await badgeService.listGroupBadges(id, requesterPlayerId(req));
  res.json(badges);
}

export async function updateGroupBadges(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateGroupBadgesSchema.parse(req.body);
  const badges = await badgeService.updateGroupBadges(id, input, requesterPlayerId(req));
  res.json(badges);
}
