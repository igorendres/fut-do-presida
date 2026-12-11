import type { Request, Response } from 'express';
import { rankingQuerySchema } from '../schemas/ranking.schema.js';
import * as rankingService from '../services/ranking.service.js';

export async function getRanking(req: Request, res: Response) {
  const query = rankingQuerySchema.parse(req.query);
  const ranking = await rankingService.getRanking(query);
  res.json(ranking);
}
