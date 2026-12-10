import { z } from 'zod';
import { idSchema, nameSchema, yearSchema } from './common.js';

export const createSeasonSchema = z.object({
  groupId: idSchema,
  name: nameSchema,
  year: yearSchema,
  isActive: z.boolean().default(false),
});

export const updateSeasonSchema = createSeasonSchema.omit({ groupId: true }).partial();

export const seasonSchema = createSeasonSchema.extend({
  id: z.string().min(1),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CreateSeasonInput = z.infer<typeof createSeasonSchema>;
export type UpdateSeasonInput = z.infer<typeof updateSeasonSchema>;
export type Season = z.infer<typeof seasonSchema>;
