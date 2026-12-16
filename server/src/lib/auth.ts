// Validação de token Bearer (Supabase Auth) e guarda de dono do perfil.
import type { NextFunction, Request, Response } from 'express';
import * as playerRepository from '../repositories/player.repository.js';
import { resolveGroup } from '../services/group.service.js';
import { ForbiddenError, NotFoundError, UnauthorizedError } from './errors.js';
import { getSupabaseAdmin } from './supabase.js';

export type AuthUser = { id: string; email: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

export function getAuthUser(req: Request): AuthUser {
  if (!req.auth) {
    throw new UnauthorizedError();
  }
  return req.auth;
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Token ausente');
  }
  return header.slice('Bearer '.length).trim();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    const { data, error } = await getSupabaseAdmin().auth.getUser(token);
    if (error || !data.user) {
      throw new UnauthorizedError('Token inválido ou expirado');
    }

    const email = data.user.email?.trim().toLowerCase();
    if (!email) {
      throw new UnauthorizedError('Conta Google sem e-mail');
    }

    req.auth = { id: data.user.id, email };
    next();
  } catch (error) {
    next(error);
  }
}

// Só o dono (mesmo e-mail do token) edita o próprio perfil/foto.
export async function requireOwnPlayer(req: Request, _res: Response, next: NextFunction) {
  try {
    const auth = getAuthUser(req);
    const id = String(req.params.id ?? '');
    const player = await playerRepository.findById(id);
    if (!player) {
      throw new NotFoundError('Jogador não encontrado');
    }
    if (player.email?.trim().toLowerCase() !== auth.email) {
      throw new ForbiddenError('Você só pode editar o próprio perfil');
    }
    next();
  } catch (error) {
    next(error);
  }
}

// Exige papel ADMIN no grupo ativo: PLAYER recebe 403 em rotas administrativas.
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const auth = getAuthUser(req);
    const group = await resolveGroup();
    const player = await playerRepository.findByGroupAndEmail(group.id, auth.email);
    if (!player || player.role !== 'ADMIN') {
      throw new ForbiddenError('Acesso restrito a administradores');
    }
    next();
  } catch (error) {
    next(error);
  }
}
