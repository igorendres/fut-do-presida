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

export function create(data: Prisma.PlayerUncheckedCreateInput) {
  return prisma.player.create({ data });
}

export function update(id: string, data: Prisma.PlayerUncheckedUpdateInput) {
  return prisma.player.update({ where: { id }, data });
}

export function remove(id: string) {
  return prisma.player.delete({ where: { id } });
}
