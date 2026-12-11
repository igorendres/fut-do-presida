import { z } from 'zod';
import { idSchema } from './common.js';

export const monthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Mês deve estar no formato YYYY-MM');

export const statsQuerySchema = z.object({
  seasonId: idSchema.optional(),
  month: monthSchema.optional(),
  playerId: idSchema.optional(),
});

export type StatsQuery = z.infer<typeof statsQuerySchema>;
