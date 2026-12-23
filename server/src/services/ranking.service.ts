import type { Player } from '@prisma/client';
import { resultForTeam } from '../lib/match-result.js';
import * as matchRepository from '../repositories/match.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import type { PlayerSummary } from '../repositories/player.repository.js';
import type { RankingQuery, RankingSortBy } from '../schemas/ranking.schema.js';
import { buildGoalkeepers } from './goalkeeper.service.js';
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

function byDesc(key: keyof Tally, left: RankingRow, right: RankingRow): number {
  return right[key] - left[key];
}

function byName(left: RankingRow, right: RankingRow): number {
  return left.player.name.localeCompare(right.player.name, 'pt-BR');
}

// Ordenações determinísticas por critério (nunca mutam a resposta original).
const COMPARATORS: Record<RankingSortBy, (left: RankingRow, right: RankingRow) => number> = {
  wins: (left, right) =>
    byDesc('V', left, right) ||
    left.J - right.J ||
    byDesc('G', left, right) ||
    byDesc('A', left, right) ||
    byName(left, right),
  goals: (left, right) =>
    byDesc('G', left, right) ||
    byDesc('A', left, right) ||
    byDesc('V', left, right) ||
    left.J - right.J ||
    byName(left, right),
  assists: (left, right) =>
    byDesc('A', left, right) ||
    byDesc('G', left, right) ||
    byDesc('V', left, right) ||
    left.J - right.J ||
    byName(left, right),
};

function compareRows(left: RankingRow, right: RankingRow, sortBy: RankingSortBy): number {
  return COMPARATORS[sortBy](left, right);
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

  const sorted = [...rows].sort((left, right) => compareRows(left, right, query.sortBy));

  return {
    season: toSeasonDto(season),
    sortBy: query.sortBy,
    players: sorted.map((row, index) => ({ ...row, rank: index + 1 })),
    // Goleiros (legado + ao vivo), mesmos dados da tela de Estatísticas.
    goalkeepers: buildGoalkeepers(players, matches),
  };
}
