import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { playerSummarySelect } from './player.repository.js';

export const matchListInclude = {
  mvpPlayer: { select: playerSummarySelect },
  antiMvpPlayer: { select: playerSummarySelect },
  presence: { select: { playerId: true } },
} satisfies Prisma.MatchInclude;

export const matchDetailInclude = {
  mvpPlayer: { select: playerSummarySelect },
  antiMvpPlayer: { select: playerSummarySelect },
  players: {
    include: { player: { select: playerSummarySelect } },
    orderBy: { player: { name: 'asc' } },
  },
  presence: {
    include: { player: { select: playerSummarySelect } },
    orderBy: { createdAt: 'asc' },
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

// Consolidação/ranking só contam partidas com janela de votação encerrada (FINISHED ou CLOSED).
export function findFinishedBySeason(seasonId: string, range?: DateRange) {
  return prisma.match.findMany({
    where: { seasonId, status: { in: ['FINISHED', 'CLOSED'] }, date: dateFilter(range) },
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

// Partidas em que o jogador está escalado (uma das equipes).
export function findLineupMatchIdsByPlayer(playerId: string) {
  return prisma.matchPlayer.findMany({
    where: { playerId },
    select: { matchId: true },
  }).then((rows) => rows.map((row) => row.matchId));
}

export function addPresence(matchId: string, playerId: string) {
  return prisma.matchPresence.upsert({
    where: { matchId_playerId: { matchId, playerId } },
    create: { matchId, playerId },
    update: {},
  });
}

// Escalar confirma presença em lote (upsert idempotente via skipDuplicates).
export function addPresenceMany(matchId: string, playerIds: string[]) {
  if (playerIds.length === 0) {
    return Promise.resolve(0);
  }
  return prisma.matchPresence.createMany({
    data: playerIds.map((playerId) => ({ matchId, playerId })),
    skipDuplicates: true,
  });
}

export function removePresence(matchId: string, playerId: string) {
  return prisma.matchPresence.deleteMany({ where: { matchId, playerId } });
}
