import { z } from 'zod';
import {
  badgeRuleTypeSchema,
  badgeScopeSchema,
  playerPositionSchema,
  playerRoleSchema,
  playerTypeSchema,
  teamSchema,
} from '../src/schemas/enums.js';

// Chave de identificação do jogador = NOME (apelido usado no app anterior).
// Email opcional (futura herança de histórico por login), nunca referência.
const nameKeySchema = z.string().trim().min(2, 'Nome muito curto').max(80, 'Nome muito longo');

const emailSchema = z
  .string()
  .trim()
  .min(5, 'Email obrigatório')
  .max(120, 'Email muito longo')
  .email('Email inválido')
  .transform((value) => value.toLowerCase());

const scoreSchema = z.coerce.number().int('Placar deve ser inteiro').min(0, 'Placar não pode ser negativo');

const countSchema = z.coerce.number().int('Valor deve ser inteiro').min(0, 'Valor não pode ser negativo');

const levelSchema = z.coerce.number().int('Nível deve ser inteiro').min(1).max(5);

// Totais agregados vindos do app anterior (tabela do rank).
export const legacyStatsSchema = z.object({
  matches: countSchema.optional(),
  wins: countSchema.optional(),
  draws: countSchema.optional(),
  losses: countSchema.optional(),
  goals: countSchema.optional(),
  assists: countSchema.optional(),
  gkMatches: countSchema.optional(),
  gkConceded: countSchema.optional(),
  gkConcededPrimary: countSchema.optional(),
  gkConcededSecondary: countSchema.optional(),
});

export const importPlayerSchema = z.object({
  name: nameKeySchema,
  fullName: z.string().trim().min(2).max(80).nullish(),
  email: emailSchema.optional(),
  avatarUrl: z.string().trim().url('URL inválida').optional(),
  position: playerPositionSchema.optional(),
  type: playerTypeSchema.optional(),
  role: playerRoleSchema.optional(),
  level: levelSchema.optional(),
  stats: legacyStatsSchema.optional(),
});

export const importMatchPlayerSchema = z.object({
  name: nameKeySchema,
  team: teamSchema,
  goals: countSchema.default(0),
  assists: countSchema.default(0),
  goalsConcededAsGk: countSchema.default(0),
  isGoalkeeper: z.boolean().optional(),
});

export const importMatchVoteSchema = z.object({
  voterName: nameKeySchema,
  mvpName: nameKeySchema.nullish(),
  antiMvpName: nameKeySchema.nullish(),
});

// CLOSED = partida já encerrada (mapeia para status FINISHED do schema).
// Fonte antiga não tem escalação: players/votes são opcionais.
export const importMatchSchema = z
  .object({
    date: z.string().datetime({ offset: true, message: 'Data inválida (use ISO 8601 com fuso)' }),
    location: z.string().trim().min(2, 'Local muito curto').max(120, 'Local muito longo'),
    status: z.enum(['CLOSED', 'FINISHED', 'OPEN']).default('CLOSED'),
    primaryScore: scoreSchema.nullish(),
    secondaryScore: scoreSchema.nullish(),
    chronicle: z.string().trim().max(2000, 'Crônica muito longa').nullish(),
    mvpName: nameKeySchema.nullish(),
    antiMvpName: nameKeySchema.nullish(),
    players: z.array(importMatchPlayerSchema).default([]),
    votes: z.array(importMatchVoteSchema).default([]),
  })
  .superRefine((match, ctx) => {
    if (match.status === 'OPEN') {
      return;
    }

    if (match.primaryScore === null || match.primaryScore === undefined) {
      ctx.addIssue({ code: 'custom', path: ['primaryScore'], message: 'Partida encerrada exige placar do Time Principal' });
    }
    if (match.secondaryScore === null || match.secondaryScore === undefined) {
      ctx.addIssue({ code: 'custom', path: ['secondaryScore'], message: 'Partida encerrada exige placar do Time Secundário' });
    }

    if (match.players.length === 0) {
      return;
    }

    const names = match.players.map((player) => player.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: 'custom', path: ['players'], message: 'Jogador duplicado na escalação' });
    }

    for (const team of ['PRIMARY', 'SECONDARY'] as const) {
      if (!match.players.some((player) => player.team === team)) {
        ctx.addIssue({ code: 'custom', path: ['players'], message: `Escalação sem jogadores no time ${team}` });
      }
    }
  });

export const importSeasonSchema = z.object({
  name: z.string().trim().min(2, 'Nome da temporada muito curto').max(60, 'Nome da temporada muito longo'),
  year: z.coerce.number().int('Ano deve ser inteiro').min(2000).max(2100),
  isActive: z.boolean().default(true),
});

export const importGroupSchema = z
  .object({
    name: z.string().trim().min(2).max(80).default('Fut do Presida'),
    primaryTeamName: z.string().trim().min(1).max(30).optional(),
    primaryTeamColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida (use #RRGGBB)').optional(),
    secondaryTeamName: z.string().trim().min(1).max(30).optional(),
    secondaryTeamColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida (use #RRGGBB)').optional(),
  })
  .default({ name: 'Fut do Presida' });

export const importBadgeSchema = z.object({
  name: z.string().trim().min(2).max(60),
  scope: badgeScopeSchema,
  description: z.string().trim().max(200).nullish(),
  ruleType: badgeRuleTypeSchema,
  tiers: z
    .array(z.object({ tier: z.string().trim().min(1), thresholdValue: countSchema }))
    .min(1, 'Badge precisa de ao menos 1 tier'),
});

export const importFileSchema = z.object({
  group: importGroupSchema,
  season: importSeasonSchema,
  players: z.array(importPlayerSchema).min(1, 'Informe ao menos 1 jogador'),
  matches: z.array(importMatchSchema).default([]),
  badges: z.array(importBadgeSchema).default([]),
});

export type ImportPlayer = z.infer<typeof importPlayerSchema>;
export type ImportLegacyStats = z.infer<typeof legacyStatsSchema>;
export type ImportMatch = z.infer<typeof importMatchSchema>;
export type ImportMatchPlayer = z.infer<typeof importMatchPlayerSchema>;
export type ImportFile = z.infer<typeof importFileSchema>;
export type ImportBadge = z.infer<typeof importBadgeSchema>;
