import { z } from 'zod';
import { nameSchema, optionalUrlSchema } from './common.js';

export const teamNameSchema = z
  .string()
  .trim()
  .min(2, 'Nome do time muito curto')
  .max(40, 'Nome do time muito longo');
export const teamColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Cor deve estar no formato hexadecimal (#RRGGBB)');
const teamLogoUrlSchema = z
  .union([z.string().trim().url('URL inválida'), z.literal(''), z.null()])
  .optional()
  .transform((value) => (value === '' ? null : value));

export const groupFieldsSchema = z.object({
  name: nameSchema,
  logoUrl: optionalUrlSchema,
  primaryTeamName: teamNameSchema.default('Branco'),
  primaryTeamColor: teamColorSchema.default('#FFFFFF'),
  primaryTeamLogoUrl: optionalUrlSchema,
  secondaryTeamName: teamNameSchema.default('Preto'),
  secondaryTeamColor: teamColorSchema.default('#DAA520'),
  secondaryTeamLogoUrl: optionalUrlSchema,
  isActive: z.boolean().default(false),
});

export const createGroupSchema = groupFieldsSchema.extend({
  primaryTeamName: teamNameSchema.default('Branco'),
  primaryTeamColor: teamColorSchema.default('#FFFFFF'),
  secondaryTeamName: teamNameSchema.default('Preto'),
  secondaryTeamColor: teamColorSchema.default('#DAA520'),
});

export const updateGroupSchema = groupFieldsSchema.partial();

export const updateGroupTeamsSchema = z
  .object({
    primaryTeamName: teamNameSchema.optional(),
    primaryTeamColor: teamColorSchema.optional(),
    primaryTeamLogoUrl: teamLogoUrlSchema,
    secondaryTeamName: teamNameSchema.optional(),
    secondaryTeamColor: teamColorSchema.optional(),
    secondaryTeamLogoUrl: teamLogoUrlSchema,
  })
  .refine(
    (teams) =>
      teams.primaryTeamName !== undefined ||
      teams.primaryTeamColor !== undefined ||
      teams.primaryTeamLogoUrl !== undefined ||
      teams.secondaryTeamName !== undefined ||
      teams.secondaryTeamColor !== undefined ||
      teams.secondaryTeamLogoUrl !== undefined,
    { message: 'Informe ao menos um campo de time' },
  );

export const groupSchema = groupFieldsSchema.extend({
  id: z.string().min(1),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
export type UpdateGroupTeamsInput = z.infer<typeof updateGroupTeamsSchema>;
export type Group = z.infer<typeof groupSchema>;
