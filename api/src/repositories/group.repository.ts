import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const groupDetailInclude = {
  players: { orderBy: { name: 'asc' } },
  seasons: { orderBy: { year: 'desc' } },
} satisfies Prisma.GroupInclude;

export function findMany() {
  return prisma.group.findMany({ orderBy: { name: 'asc' } });
}

export function findById(id: string) {
  return prisma.group.findUnique({ where: { id } });
}

export function findByIdWithDetails(id: string) {
  return prisma.group.findUnique({ where: { id }, include: groupDetailInclude });
}

export function findActive() {
  return prisma.group.findFirst({ where: { isActive: true }, orderBy: { updatedAt: 'desc' } });
}

export function findActiveWithDetails() {
  return prisma.group.findFirst({
    where: { isActive: true },
    include: {
      ...groupDetailInclude,
      seasons: { where: { isActive: true }, orderBy: { year: 'desc' } },
    },
  });
}

export function create(data: Prisma.GroupCreateInput) {
  return prisma.group.create({ data });
}

export function update(id: string, data: Prisma.GroupUpdateInput) {
  return prisma.group.update({ where: { id }, data });
}

export function activate(id: string) {
  return prisma.$transaction(async (tx) => {
    await tx.group.updateMany({ where: { isActive: true }, data: { isActive: false } });
    return tx.group.update({ where: { id }, data: { isActive: true } });
  });
}

