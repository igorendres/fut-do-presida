import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import type { PlayerPosition, PlayerType } from '../schemas/enums.js';

export const playerSummarySelect = {
  id: true,
  groupId: true,
  name: true,
  nickname: true,
  avatarUrl: true,
  position: true,
  type: true,
  role: true,
  level: true,
} satisfies Prisma.PlayerSelect;

export type PlayerSummary = Prisma.PlayerGetPayload<{ select: typeof playerSummarySelect }>;

type PlayerFilters = {
  position?: PlayerPosition;
  type?: PlayerType;
};

export function findManyByGroup(groupId: string, filters: PlayerFilters = {}) {
  return prisma.player.findMany({
    where: { groupId, position: filters.position, type: filters.type },
    orderBy: { name: 'asc' },
  });
}

export function findById(id: string) {
  return prisma.player.findUnique({ where: { id } });
}

export function findByIds(ids: string[]) {
  return prisma.player.findMany({
    where: { id: { in: ids } },
    select: playerSummarySelect,
  });
}

export function findByGroupAndName(groupId: string, name: string) {
  return prisma.player.findUnique({ where: { groupId_name: { groupId, name } } });
}

// Usado para bloquear rebaixar/remover o último ADMIN do grupo.
export function countAdminsByGroup(groupId: string) {
  return prisma.player.count({ where: { groupId, role: 'ADMIN' } });
}

// Vínculo por e-mail (login Google herda histórico). Case-insensitive: e-mails do Google variam em caixa.
export function findByGroupAndEmail(groupId: string, email: string) {
  return prisma.player.findFirst({
    where: { groupId, email: { equals: email, mode: 'insensitive' } },
  });
}

// Candidato a vínculo para legado importado sem e-mail: casa por nome ou apelido.
export function findLinkCandidate(groupId: string, name: string, nickname: string) {
  return prisma.player.findFirst({
    where: {
      groupId,
      OR: [
        { name: { equals: name, mode: 'insensitive' } },
        { name: { equals: nickname, mode: 'insensitive' } },
        { nickname: { equals: name, mode: 'insensitive' } },
        { nickname: { equals: nickname, mode: 'insensitive' } },
      ],
    },
  });
}

export function create(data: Prisma.PlayerUncheckedCreateInput) {
  return prisma.player.create({ data });
}

export function update(id: string, data: Prisma.PlayerUncheckedUpdateInput) {
  return prisma.player.update({ where: { id }, data });
}

export function remove(id: string) {
  return prisma.player.delete({ where: { id } });
}
