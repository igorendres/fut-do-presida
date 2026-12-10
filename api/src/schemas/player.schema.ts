import { z } from 'zod';
import { idSchema, nameSchema, optionalUrlSchema } from './common.js';
import { playerPositionSchema, playerRoleSchema, playerTypeSchema } from './enums.js';

const levelSchema = z.coerce.number().int('Nível deve ser inteiro').min(1).max(5);
const nicknameSchema = z.string().trim().max(40, 'Apelido muito longo').optional();

export const playerFieldsSchema = z.object({
  name: nameSchema,
  nickname: nicknameSchema,
  avatarUrl: optionalUrlSchema,
  position: playerPositionSchema,
  type: playerTypeSchema,
  role: playerRoleSchema,
  level: levelSchema,
});

export const createPlayerSchema = z.object({
  groupId: idSchema.optional(),
  ...playerFieldsSchema.shape,
  type: playerTypeSchema.default('AVULSO'),
  role: playerRoleSchema.default('PLAYER'),
  level: levelSchema.default(3),
});

export const updatePlayerSchema = playerFieldsSchema.partial();

export const updatePlayerProfileSchema = z
  .object({
    name: nameSchema.optional(),
    nickname: z.string().trim().max(40, 'Apelido muito longo').nullish(),
    avatarUrl: z
      .union([z.string().trim().url('URL inválida'), z.literal(''), z.null()])
      .optional()
      .transform((value) => (value === '' ? null : value)),
    position: playerPositionSchema.optional(),
  })
  .refine((profile) => Object.values(profile).some((value) => value !== undefined), {
    message: 'Informe ao menos um campo para atualizar',
  });

export const playerSchema = playerFieldsSchema.extend({
  id: z.string().min(1),
  groupId: z.string().min(1),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const playerQuerySchema = z.object({
  groupId: idSchema.optional(),
  position: playerPositionSchema.optional(),
  type: playerTypeSchema.optional(),
});

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
export type UpdatePlayerInput = z.infer<typeof updatePlayerSchema>;
export type UpdatePlayerProfileInput = z.infer<typeof updatePlayerProfileSchema>;
export type PlayerQuery = z.infer<typeof playerQuerySchema>;
export type Player = z.infer<typeof playerSchema>;
