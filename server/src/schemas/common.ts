import { z } from 'zod';

export const idSchema = z.string().trim().min(1, 'ID obrigatório');
export const nameSchema = z.string().trim().min(2, 'Nome muito curto').max(80, 'Nome muito longo');
export const urlSchema = z.string().trim().url('URL inválida');
export const optionalUrlSchema = z
  .union([urlSchema, z.literal('')])
  .optional()
  .transform((value) => (value === '' ? undefined : value));

export const dateSchema = z.coerce.date({ error: 'Data inválida' });
export const yearSchema = z.coerce
  .number()
  .int('Ano deve ser inteiro')
  .min(2000, 'Ano inválido')
  .max(2100, 'Ano inválido');
export const scoreSchema = z.coerce.number().int().min(0, 'Placar não pode ser negativo');
export const statSchema = z.coerce.number().int().min(0, 'Valor não pode ser negativo').default(0);

export const idParamSchema = z.object({ id: idSchema });

export type IdParam = z.infer<typeof idParamSchema>;
