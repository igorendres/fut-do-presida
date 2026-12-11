import { z } from 'zod';
import { idSchema, nameSchema } from './common.js';
import { badgeRuleTypeSchema, badgeScopeSchema, badgeTierSchema } from './enums.js';

const descriptionSchema = z.string().trim().max(240, 'Descrição muito longa').optional();

export const badgeTierInputSchema = z.object({
  tier: badgeTierSchema,
  thresholdValue: z.coerce.number().int('Valor do tier deve ser inteiro').min(0),
});

export const createBadgeDefinitionSchema = z.object({
  groupId: idSchema.optional(),
  name: nameSchema,
  scope: badgeScopeSchema.default('SEASON'),
  description: descriptionSchema,
  ruleType: badgeRuleTypeSchema,
  ruleThreshold: z.coerce.number().int('Regra deve ser inteira').min(0).default(0),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
  tiers: z.array(badgeTierInputSchema).length(5, 'Informe exatamente 5 tiers'),
});

export const updateBadgeDefinitionSchema = createBadgeDefinitionSchema.partial();

export const adminBadgeUpdateSchema = z.object({
  id: idSchema,
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  tiers: z.array(badgeTierInputSchema).length(5, 'Informe exatamente 5 tiers').optional(),
});

export const updateGroupBadgesSchema = z.object({
  badges: z.array(adminBadgeUpdateSchema).min(1, 'Informe ao menos uma badge'),
});

export const badgeDefinitionSchema = createBadgeDefinitionSchema.extend({
  id: z.string().min(1),
  groupId: z.string().min(1),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type BadgeTierInput = z.infer<typeof badgeTierInputSchema>;
export type CreateBadgeDefinitionInput = z.infer<typeof createBadgeDefinitionSchema>;
export type UpdateBadgeDefinitionInput = z.infer<typeof updateBadgeDefinitionSchema>;
export type AdminBadgeUpdateInput = z.infer<typeof adminBadgeUpdateSchema>;
export type UpdateGroupBadgesInput = z.infer<typeof updateGroupBadgesSchema>;
export type BadgeDefinition = z.infer<typeof badgeDefinitionSchema>;
