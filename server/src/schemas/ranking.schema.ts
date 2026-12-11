import { z } from 'zod';
import { idSchema } from './common.js';

export const RANKING_SORT_FIELDS = ['wins', 'goals', 'assists'] as const;
export const rankingSortSchema = z.enum(RANKING_SORT_FIELDS);

export const rankingQuerySchema = z.object({
  seasonId: idSchema.optional(),
  sortBy: rankingSortSchema.default('wins'),
});

export type RankingSortBy = z.infer<typeof rankingSortSchema>;
export type RankingQuery = z.infer<typeof rankingQuerySchema>;
