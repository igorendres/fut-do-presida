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

const matchFieldsSchema = z.object({
  seasonId: idSchema,
  date: dateSchema,
  location: locationSchema,
  status: matchStatusSchema,
  whiteScore: scoreSchema.nullish(),
  blackScore: scoreSchema.nullish(),
  chronicle: chronicleSchema,
  mvpPlayerId: idSchema.nullish(),
  antiMvpPlayerId: idSchema.nullish(),
});

function validateFinishedResult(
  match: {
    status?: string;
    whiteScore?: number | null;
    blackScore?: number | null;
    mvpPlayerId?: string | null;
    antiMvpPlayerId?: string | null;
  },
  ctx: z.RefinementCtx,
) {
  if (match.status !== 'FINISHED') {
    return;
  }

  if (match.whiteScore === null || match.whiteScore === undefined) {
    ctx.addIssue({ code: 'custom', message: 'Placar do time primário obrigatório', path: ['whiteScore'] });
  }

  if (match.blackScore === null || match.blackScore === undefined) {
    ctx.addIssue({ code: 'custom', message: 'Placar do time secundário obrigatório', path: ['blackScore'] });
  }

  if (match.mvpPlayerId && match.mvpPlayerId === match.antiMvpPlayerId) {
    ctx.addIssue({
      code: 'custom',
      message: 'MVP e Anti-MVP não podem ser o mesmo jogador',
      path: ['antiMvpPlayerId'],
    });
  }
}

export const createMatchSchema = matchFieldsSchema
  .extend({
    seasonId: idSchema.optional(),
    status: matchStatusSchema.default('OPEN'),
    players: z.array(matchPlayerInputSchema).default([]),
  })
  .superRefine(validateFinishedResult);

export const updateMatchSchema = matchFieldsSchema.partial().superRefine(validateFinishedResult);

export const finishMatchSchema = z.object({
  whiteScore: scoreSchema,
  blackScore: scoreSchema,
  chronicle: chronicleSchema,
  mvpPlayerId: idSchema.nullish(),
  antiMvpPlayerId: idSchema.nullish(),
  players: z.array(matchPlayerInputSchema).optional(),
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
export type FinishMatchInput = z.infer<typeof finishMatchSchema>;
export type SetMatchTeamsInput = z.infer<typeof setMatchTeamsSchema>;
export type AutoBalanceTeamsInput = z.infer<typeof autoBalanceTeamsSchema>;
