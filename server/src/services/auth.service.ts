import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError } from '../lib/errors.js';
import * as playerRepository from '../repositories/player.repository.js';
import type { OnboardingInput } from '../schemas/auth.schema.js';
import { resolveGroup } from './group.service.js';

// E-mail dummy do histórico importado (ex.: igor@presida.com) não é conta de ninguém:
// conta como "sem vínculo" e pode ser sobrescrito pelo e-mail real do Google.
const PLACEHOLDER_EMAIL_DOMAIN = '@presida.com';

function isUnclaimedEmail(email: string | null | undefined): boolean {
  if (!email) {
    return true;
  }
  return email.trim().toLowerCase().endsWith(PLACEHOLDER_EMAIL_DOMAIN);
}

export async function getMe(email: string) {
  const group = await resolveGroup();
  const player = await playerRepository.findByGroupAndEmail(group.id, email);
  return {
    email,
    player,
    needsOnboarding: player === null,
  };
}

// Vincula a conta Google ao perfil do legado (histórico inteiro preservado na mesma linha).
export async function linkPlayer(email: string, playerId: string) {
  const group = await resolveGroup();
  const player = await playerRepository.findById(playerId);

  if (!player || player.groupId !== group.id) {
    throw new NotFoundError('Jogador não encontrado');
  }

  const currentEmail = player.email?.trim().toLowerCase();
  if (currentEmail === email) {
    return player;
  }
  if (currentEmail && !isUnclaimedEmail(currentEmail)) {
    throw new ConflictError('Este perfil já está vinculado a outra conta');
  }

  try {
    return await playerRepository.update(playerId, { email });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError('Sua conta já está vinculada a outro perfil');
    }
    throw error;
  }
}

// Cadastro inicial: cria jogador já vinculado ao e-mail do Google.
// Se o jogador com esse e-mail já existir (histórico importado), devolve o perfil existente.
export async function onboard(email: string, input: OnboardingInput) {
  const group = await resolveGroup();

  const existing = await playerRepository.findByGroupAndEmail(group.id, email);
  if (existing) {
    return existing;
  }

  const candidate =
    (await playerRepository.findByGroupAndName(group.id, input.name)) ??
    (await playerRepository.findLinkCandidate(group.id, input.name, input.nickname));

  if (candidate && candidate.id !== input.ignorePlayerId) {
    // Legado importado costuma vir sem e-mail: oferece vínculo em vez de bloquear.
    throw new ConflictError('Já existe um jogador com esse nome no grupo', {
      needsLink: true,
      playerId: candidate.id,
      name: candidate.name,
      position: candidate.position,
      hasEmail: !isUnclaimedEmail(candidate.email),
    });
  }

  try {
    return await playerRepository.create({
      groupId: group.id,
      email,
      name: input.name,
      nickname: input.nickname,
      position: input.position,
    });
  } catch (error) {
    // Corrida: outra requisição vinculou o mesmo e-mail antes — devolve o vínculo já criado.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const linked = await playerRepository.findByGroupAndEmail(group.id, email);
      if (linked) {
        return linked;
      }
    }
    throw error;
  }
}
