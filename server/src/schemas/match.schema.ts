import { z } from 'zod';
import { dateSchema, idSchema, scoreSchema, statSchema } from './common.js';
import { matchStatusSchema, teamSchema } from './enums.js';

const locationSchema = z.string().trim().min(2, 'Local obrigatório').max(120, 'Local muito longo');
const chronicleSchema = z.string().trim().max(2000, 'Crônica muito longa').nullish();

export const matchPlayerInputSchema = z.object({
  playerId: idSchema,
  team: teamSchema,
  isGoalkeeper: z.boolean().default(false),
  goals: statSchema,
  assists: statSchema,
  goalsConcededAsGk: statSchema,
});

// Status NÃO faz parte do update comum: troca só via PATCH /matches/:id/status (máquina de estados).
const matchFieldsSchema = z.object({
  seasonId: idSchema,
  date: dateSchema,
  location: locationSchema,
  whiteScore: scoreSchema.nullish(),
  blackScore: scoreSchema.nullish(),
  chronicle: chronicleSchema,
  mvpPlayerId: idSchema.nullish(),
  antiMvpPlayerId: idSchema.nullish(),
});

export const createMatchSchema = matchFieldsSchema
  .extend({
    seasonId: idSchema.optional(),
    status: matchStatusSchema.default('DRAFT'),
    players: z.array(matchPlayerInputSchema).default([]),
  })
  .refine((match) => match.status === 'DRAFT' || match.status === 'OPEN', {
    message: 'Partida nova só pode nascer em Rascunho ou Aberta',
    path: ['status'],
  });

export const updateMatchSchema = matchFieldsSchema.partial();

export const transitionMatchSchema = z.object({
  status: matchStatusSchema,
  // Escolha manual do Admin apenas em empate de MVP/MVP Inverso ao fechar.
  mvpPlayerId: idSchema.nullish(),
  antiMvpPlayerId: idSchema.nullish(),
});

export const setMatchPresenceSchema = z.object({
  playerId: idSchema,
  present: z.boolean(),
});

export const setMatchTeamsSchema = z.object({
  players: z.array(matchPlayerInputSchema).min(2, 'Informe pelo menos 2 jogadores'),
});

export const autoBalanceTeamsSchema = z.object({
  playerIds: z.array(idSchema).min(2, 'Informe pelo menos 2 jogadores').optional(),
  teamSize: z.coerce.number().int().min(2).max(11).optional(),
});

export const matchListQuerySchema = z.object({
  seasonId: idSchema.optional(),
});

export type MatchPlayerInput = z.infer<typeof matchPlayerInputSchema>;
export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export type UpdateMatchInput = z.infer<typeof updateMatchSchema>;
export type TransitionMatchInput = z.infer<typeof transitionMatchSchema>;
export type SetMatchPresenceInput = z.infer<typeof setMatchPresenceSchema>;
export type SetMatchTeamsInput = z.infer<typeof setMatchTeamsSchema>;
export type AutoBalanceTeamsInput = z.infer<typeof autoBalanceTeamsSchema>;
