import type { Request, Response } from 'express';
import { getAuthUser } from '../lib/auth.js';
import * as playerRepository from '../repositories/player.repository.js';
import { statsQuerySchema } from '../schemas/stats.schema.js';
import * as statsService from '../services/stats.service.js';
import { resolveGroup } from '../services/group.service.js';

export async function getStats(req: Request, res: Response) {
  const query = statsQuerySchema.parse(req.query);
  // Stats individuais sempre do usuário do token: ignora playerId do client.
  const auth = getAuthUser(req);
  const group = await resolveGroup();
  const me = await playerRepository.findByGroupAndEmail(group.id, auth.email);
  const stats = await statsService.getStats({ ...query, playerId: me?.id });
  res.json(stats);
}
