import { BadRequestError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import * as badgeRepository from '../repositories/badge.repository.js';
import * as groupRepository from '../repositories/group.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import type { UpdateGroupBadgesInput } from '../schemas/badge.schema.js';

async function assertGroupExists(groupId: string) {
  const group = await groupRepository.findById(groupId);
  if (!group) {
    throw new NotFoundError('Grupo não encontrado');
  }
  return group;
}

async function assertAdmin(groupId: string, requesterPlayerId?: string) {
  if (!requesterPlayerId) {
    throw new ForbiddenError('Informe o jogador administrador no header x-player-id');
  }

  const player = await playerRepository.findById(requesterPlayerId);
  if (!player || player.groupId !== groupId || player.role !== 'ADMIN') {
    throw new ForbiddenError('Apenas administradores do grupo podem gerenciar badges');
  }
}

function assertTierOrder(tiers: NonNullable<UpdateGroupBadgesInput['badges'][number]['tiers']>) {
  const unique = new Set(tiers.map((tier) => tier.tier));
  if (unique.size !== tiers.length) {
    throw new BadRequestError('Tiers duplicados na badge');
  }

  const ordered = [...tiers].sort((left, right) => left.thresholdValue - right.thresholdValue);
  if (ordered.some((tier, index) => tier.thresholdValue === ordered[index - 1]?.thresholdValue)) {
    throw new BadRequestError('Thresholds das badges devem ser crescentes e distintos');
  }
}

export async function listGroupBadges(groupId: string, requesterPlayerId?: string) {
  await assertGroupExists(groupId);
  await assertAdmin(groupId, requesterPlayerId);
  return badgeRepository.findByGroup(groupId);
}

export async function updateGroupBadges(
  groupId: string,
  input: UpdateGroupBadgesInput,
  requesterPlayerId?: string,
) {
  await assertGroupExists(groupId);
  await assertAdmin(groupId, requesterPlayerId);

  for (const badge of input.badges) {
    if (badge.tiers) {
      assertTierOrder(badge.tiers);
    }
  }

  try {
    await badgeRepository.updateGroupBadges(groupId, input.badges);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('BADGE_NOT_FOUND:')) {
      throw new NotFoundError('Badge não encontrada no grupo');
    }
    throw error;
  }

  return badgeRepository.findByGroup(groupId);
}
