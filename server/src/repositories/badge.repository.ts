import { prisma } from '../lib/prisma.js';
import type { AdminBadgeUpdateInput } from '../schemas/badge.schema.js';

const badgeInclude = {
  tiers: { orderBy: { thresholdValue: 'asc' as const } },
};

export function findActiveByGroup(groupId: string) {
  return prisma.badgeDefinition.findMany({
    where: { groupId, isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: badgeInclude,
  });
}

export function findByGroup(groupId: string) {
  return prisma.badgeDefinition.findMany({
    where: { groupId },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: badgeInclude,
  });
}

export function findById(id: string) {
  return prisma.badgeDefinition.findUnique({ where: { id }, include: badgeInclude });
}

export function updateGroupBadges(groupId: string, updates: AdminBadgeUpdateInput[]) {
  return prisma.$transaction(async (tx) => {
    for (const update of updates) {
      const badge = await tx.badgeDefinition.findUnique({ where: { id: update.id } });
      if (!badge || badge.groupId !== groupId) {
        throw new Error(`BADGE_NOT_FOUND:${update.id}`);
      }

      await tx.badgeDefinition.update({
        where: { id: update.id },
        data: { isActive: update.isActive, sortOrder: update.sortOrder },
      });

      for (const tier of update.tiers ?? []) {
        await tx.badgeTier.upsert({
          where: { badgeDefinitionId_tier: { badgeDefinitionId: update.id, tier: tier.tier } },
          create: { badgeDefinitionId: update.id, tier: tier.tier, thresholdValue: tier.thresholdValue },
          update: { thresholdValue: tier.thresholdValue },
        });
      }
    }
  });
}
