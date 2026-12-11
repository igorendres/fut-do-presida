import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { playerSummarySelect } from './player.repository.js';

export const matchListInclude = {
  mvpPlayer: { select: playerSummarySelect },
  antiMvpPlayer: { select: playerSummarySelect },
} satisfies Prisma.MatchInclude;

export const matchDetailInclude = {
  mvpPlayer: { select: playerSummarySelect },
  antiMvpPlayer: { select: playerSummarySelect },
  players: {
    include: { player: { select: playerSummarySelect } },
    orderBy: { player: { name: 'asc' } },
  },
  votes: {
    include: {
      voterPlayer: { select: playerSummarySelect },
      mvpTarget: { select: playerSummarySelect },
      antiMvpTarget: { select: playerSummarySelect },
    },
  },
} satisfies Prisma.MatchInclude;

export type MatchListItem = Prisma.MatchGetPayload<{ include: typeof matchListInclude }>;
export type MatchDetail = Prisma.MatchGetPayload<{ include: typeof matchDetailInclude }>;

type DateRange = {
  gte?: Date;
  lt?: Date;
};

type MatchPlayerWrite = {
  playerId: string;
  team: 'PRIMARY' | 'SECONDARY';
  isGoalkeeper: boolean;
  goals: number;
  assists: number;
  goalsConcededAsGk: number;
};

function dateFilter(range?: DateRange) {
  if (!range) {
    return undefined;
  }
  return { gte: range.gte, lt: range.lt };
}

export function findManyBySeason(seasonId: string, range?: DateRange) {
  return prisma.match.findMany({
    where: { seasonId, date: dateFilter(range) },
    orderBy: { date: 'desc' },
    include: matchListInclude,
  });
}

export function findFinishedBySeason(seasonId: string, range?: DateRange) {
  return prisma.match.findMany({
    where: { seasonId, status: 'FINISHED', date: dateFilter(range) },
    orderBy: { date: 'desc' },
    include: matchDetailInclude,
  });
}

export function findById(id: string) {
  return prisma.match.findUnique({ where: { id }, include: matchDetailInclude });
}

export function create(data: Prisma.MatchUncheckedCreateInput) {
  return prisma.match.create({ data, include: matchDetailInclude });
}

export function update(id: string, data: Prisma.MatchUncheckedUpdateInput) {
  return prisma.match.update({ where: { id }, data, include: matchDetailInclude });
}

export function replacePlayers(matchId: string, players: MatchPlayerWrite[]) {
  return prisma.$transaction(async (tx) => {
    await tx.matchPlayer.deleteMany({ where: { matchId } });
    await tx.matchPlayer.createMany({
      data: players.map((player) => ({ matchId, ...player })),
    });
  });
}

export function remove(id: string) {
  return prisma.match.delete({ where: { id } });
}
