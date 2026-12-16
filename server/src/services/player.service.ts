import { ConflictError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import * as playerRepository from '../repositories/player.repository.js';
import type {
  CreatePlayerInput,
  PlayerQuery,
  UpdatePlayerInput,
  UpdatePlayerProfileInput,
} from '../schemas/player.schema.js';
import { resolveGroup } from './group.service.js';

export async function listPlayers(query: PlayerQuery) {
  const group = await resolveGroup(query.groupId);
  const players = await playerRepository.findManyByGroup(group.id, {
    position: query.position,
    type: query.type,
  });

  return {
    group: { id: group.id, name: group.name },
    players,
  };
}

export async function getPlayer(id: string) {
  const player = await playerRepository.findById(id);
  if (!player) {
    throw new NotFoundError('Jogador não encontrado');
  }
  return player;
}

export async function createPlayer(input: CreatePlayerInput) {
  const group = await resolveGroup(input.groupId);

  const existing = await playerRepository.findByGroupAndName(group.id, input.name);
  if (existing) {
    throw new ConflictError('Já existe um jogador com esse nome no grupo');
  }

  return playerRepository.create({
    groupId: group.id,
    name: input.name,
    nickname: input.nickname ?? null,
    avatarUrl: input.avatarUrl ?? null,
    position: input.position,
    type: input.type,
    role: input.role,
    level: input.level,
  });
}

async function assertNotLastAdmin(player: { groupId: string; role: string }) {
  if (player.role !== 'ADMIN') {
    return;
  }
  const admins = await playerRepository.countAdminsByGroup(player.groupId);
  if (admins <= 1) {
    throw new ForbiddenError('O grupo precisa manter pelo menos um administrador');
  }
}

export async function updatePlayer(id: string, input: UpdatePlayerInput) {
  const player = await playerRepository.findById(id);
  if (!player) {
    throw new NotFoundError('Jogador não encontrado');
  }

  // Rebaixar o último ADMIN deixaria o grupo sem gestão.
  if (input.role === 'PLAYER' && player.role === 'ADMIN') {
    await assertNotLastAdmin(player);
  }

  if (input.name && input.name !== player.name) {
    const existing = await playerRepository.findByGroupAndName(player.groupId, input.name);
    if (existing) {
      throw new ConflictError('Já existe um jogador com esse nome no grupo');
    }
  }

  return playerRepository.update(id, input);
}

export async function updatePlayerProfile(id: string, input: UpdatePlayerProfileInput) {
  const player = await playerRepository.findById(id);
  if (!player) {
    throw new NotFoundError('Jogador não encontrado');
  }

  if (input.name && input.name !== player.name) {
    const existing = await playerRepository.findByGroupAndName(player.groupId, input.name);
    if (existing) {
      throw new ConflictError('Já existe um jogador com esse nome no grupo');
    }
  }

  return playerRepository.update(id, {
    name: input.name,
    nickname: input.nickname,
    avatarUrl: input.avatarUrl,
    position: input.position,
  });
}

export async function deletePlayer(id: string) {
  const player = await playerRepository.findById(id);
  if (!player) {
    throw new NotFoundError('Jogador não encontrado');
  }

  await assertNotLastAdmin(player);
  await playerRepository.remove(id);
}
