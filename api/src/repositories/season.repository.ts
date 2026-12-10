import { prisma } from '../lib/prisma.js';

export function findById(id: string) {
  return prisma.season.findUnique({ where: { id } });
}

export function findActiveByGroup(groupId: string) {
  return prisma.season.findFirst({
    where: { groupId, isActive: true },
    orderBy: { year: 'desc' },
  });
}

export function findManyByGroup(groupId: string) {
  return prisma.season.findMany({
    where: { groupId },
    orderBy: { year: 'desc' },
  });
}
