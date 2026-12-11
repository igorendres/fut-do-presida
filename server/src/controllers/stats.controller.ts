import type { Request, Response } from 'express';
import { statsQuerySchema } from '../schemas/stats.schema.js';
import * as statsService from '../services/stats.service.js';

export async function getStats(req: Request, res: Response) {
  const query = statsQuerySchema.parse(req.query);
  const stats = await statsService.getStats(query);
  res.json(stats);
}
