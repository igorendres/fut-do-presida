import type { Player } from '@prisma/client';
import { resultForTeam } from '../lib/match-result.js';
import * as matchRepository from '../repositories/match.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import type { PlayerSummary } from '../repositories/player.repository.js';
import type { RankingQuery } from '../schemas/ranking.schema.js';
import { resolveSeason, toSeasonDto } from './season.service.js';

type Tally = {
  J: number;
  V: number;
  E: number;
  D: number;
  G: number;
  A: number;
};

export type RankingRow = Tally & {
  rank: number;
  player: PlayerSummary;
  isLastMatchMvp: boolean;
};

function emptyTally(): Tally {
  return { J: 0, V: 0, E: 0, D: 0, G: 0, A: 0 };
}

function toSummary(player: Player): PlayerSummary {
  return {
    id: player.id,
    groupId: player.groupId,
    name: player.name,
    nickname: player.nickname,
    avatarUrl: player.avatarUrl,
    position: player.position,
    type: player.type,
    role: player.role,
    level: player.level,
  };
}

function compareRows(left: RankingRow, right: RankingRow): number {
  if (right.V !== left.V) {
    return right.V - left.V;
  }

  if (left.J !== right.J) {
    return left.J - right.J;
  }

  if (right.G !== left.G) {
    return right.G - left.G;
  }

  if (right.A !== left.A) {
    return right.A - left.A;
  }

  return left.player.name.localeCompare(right.player.name, 'pt-BR');
}

export async function getRanking(query: RankingQuery) {
  const season = await resolveSeason(query.seasonId);

  const [players, matches] = await Promise.all([
    playerRepository.findManyByGroup(season.groupId),
    matchRepository.findFinishedBySeason(season.id),
  ]);

  // Totais legados (app anterior) + derivados de MatchPlayer na leitura.
  const tallies = new Map<string, Tally>(
    players.map((player) => [
      player.id,
      {
        J: player.legacyMatches,
        V: player.legacyWins,
        E: player.legacyDraws,
        D: player.legacyLosses,
        G: player.legacyGoals,
        A: player.legacyAssists,
      },
    ]),
  );

  for (const match of matches) {
    if (match.whiteScore === null || match.blackScore === null) {
      continue;
    }

    for (const entry of match.players) {
      const tally = tallies.get(entry.playerId);
      if (!tally) {
        continue;
      }

      const result = resultForTeam(entry.team as 'PRIMARY' | 'SECONDARY', match.whiteScore, match.blackScore);
      tally.J += 1;
      tally.G += entry.goals;
      tally.A += entry.assists;

      if (result === 'V') {
        tally.V += 1;
      } else if (result === 'E') {
        tally.E += 1;
      } else {
        tally.D += 1;
      }
    }
  }

  const lastFinished = matches.at(0);
  const lastMvpId = lastFinished?.mvpPlayerId ?? null;

  const rows: RankingRow[] = players.map((player) => ({
    rank: 0,
    player: toSummary(player),
    ...(tallies.get(player.id) ?? emptyTally()),
    isLastMatchMvp: lastMvpId !== null && player.id === lastMvpId,
  }));

  rows.sort(compareRows);

  return {
    season: toSeasonDto(season),
    sortBy: query.sortBy,
    players: rows.map((row, index) => ({ ...row, rank: index + 1 })),
  };
}
