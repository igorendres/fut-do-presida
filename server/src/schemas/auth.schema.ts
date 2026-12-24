import { z } from 'zod';
import { nameSchema } from './common.js';

// Cadastro inicial: exatamente 4 campos (nome, apelido, e-mail, posição).
// E-mail vem do token Google (não do corpo); posição = lista completa do app.
export const ONBOARDING_POSITIONS = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'] as const;

export const onboardingSchema = z.object({
  name: nameSchema,
  nickname: z.string().trim().min(2, 'Apelido muito curto').max(40, 'Apelido muito longo'),
  position: z.enum(ONBOARDING_POSITIONS, { message: 'Posição inválida' }),
  // Candidato descartado pelo usuário ("não sou eu") — pula o conflito na nova tentativa.
  ignorePlayerId: z.string().trim().min(1).optional(),
});

export const linkPlayerSchema = z.object({
  playerId: z.string().trim().min(1, 'ID do jogador obrigatório'),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
