import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { playerSummarySelect } from './player.repository.js';

export const voteInclude = {
  voterPlayer: { select: playerSummarySelect },
  mvpTarget: { select: playerSummarySelect },
  antiMvpTarget: { select: playerSummarySelect },
} satisfies Prisma.MatchVoteInclude;

export type VoteWithPlayers = Prisma.MatchVoteGetPayload<{ include: typeof voteInclude }>;

type PlayerStatUpdate = {
  playerId: string;
  goals: number;
  assists: number;
};

export function findByMatch(matchId: string) {
  return prisma.matchVote.findMany({
    where: { matchId },
    orderBy: { createdAt: 'asc' },
    include: voteInclude,
  });
}

// IDs das partidas onde o jogador já enviou submissão (barra de pendência + banner inicial).
export function findVotedMatchIds(voterPlayerId: string) {
  return prisma.matchVote.findMany({
    where: { voterPlayerId },
    select: { matchId: true },
  }).then((rows) => rows.map((row) => row.matchId));
}

export function upsert(
  matchId: string,
  voterPlayerId: string,
  mvpTargetId: string | null,
  antiMvpTargetId: string | null,
) {
  return prisma.matchVote.upsert({
    where: { matchId_voterPlayerId: { matchId, voterPlayerId } },
    create: { matchId, voterPlayerId, mvpTargetId, antiMvpTargetId },
    update: { mvpTargetId, antiMvpTargetId },
    include: voteInclude,
  });
}

export function updatePlayerStats(matchId: string, players: PlayerStatUpdate[]) {
  return prisma.$transaction(
    players.map((entry) =>
      prisma.matchPlayer.update({
        where: { matchId_playerId: { matchId, playerId: entry.playerId } },
        data: { goals: entry.goals, assists: entry.assists },
      }),
    ),
  );
}
