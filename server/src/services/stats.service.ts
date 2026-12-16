import { NotFoundError } from '../lib/errors.js';
import { resultForTeam, type MatchResult } from '../lib/match-result.js';
import * as badgeRepository from '../repositories/badge.repository.js';
import * as matchRepository from '../repositories/match.repository.js';
import type { MatchDetail } from '../repositories/match.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import type { BadgeRuleType, Team } from '../schemas/enums.js';
import type { StatsQuery } from '../schemas/stats.schema.js';
import { resolveSeason, toSeasonDto } from './season.service.js';
type TeamGeneral = {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
};

type IndividualTally = {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
};

type PlayerMetrics = {
  goals: number;
  assists: number;
  matches: number;
  wins: number;
  mvps: number;
  bestGoals: number;
  goalsConcededAsGk: number;
};

function emptyTeamGeneral(): TeamGeneral {
  return {
    matches: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDiff: 0,
  };
}

function emptyTally(): IndividualTally {
  return { matches: 0, wins: 0, draws: 0, losses: 0, goals: 0, assists: 0 };
}

function applyResult(tally: IndividualTally, result: MatchResult) {
  tally.matches += 1;

  if (result === 'V') {
    tally.wins += 1;
  } else if (result === 'E') {
    tally.draws += 1;
  } else {
    tally.losses += 1;
  }
}

function monthRange(month: string): { gte: Date; lt: Date } {
  const [year = '', monthPart = ''] = month.split('-');
  const numericYear = Number(year);
  const numericMonth = Number(monthPart);

  return {
    gte: new Date(Date.UTC(numericYear, numericMonth - 1, 1)),
    lt: new Date(Date.UTC(numericYear, numericMonth, 1)),
  };
}

function buildGeneralStats(matches: MatchDetail[]) {
  const general: Record<Team, TeamGeneral> = {
    PRIMARY: emptyTeamGeneral(),
    SECONDARY: emptyTeamGeneral(),
  };

  for (const match of matches) {
    if (match.whiteScore === null || match.blackScore === null) {
      continue;
    }

    general.PRIMARY.matches += 1;
    general.SECONDARY.matches += 1;
    general.PRIMARY.goalsFor += match.whiteScore;
    general.PRIMARY.goalsAgainst += match.blackScore;
    general.SECONDARY.goalsFor += match.blackScore;
    general.SECONDARY.goalsAgainst += match.whiteScore;

    for (const team of ['PRIMARY', 'SECONDARY'] as const) {
      const result = resultForTeam(team, match.whiteScore, match.blackScore);
      if (result === 'V') {
        general[team].wins += 1;
      } else if (result === 'E') {
        general[team].draws += 1;
      } else {
        general[team].losses += 1;
      }
    }
  }

  general.PRIMARY.goalDiff = general.PRIMARY.goalsFor - general.PRIMARY.goalsAgainst;
  general.SECONDARY.goalDiff = general.SECONDARY.goalsFor - general.SECONDARY.goalsAgainst;

  return { matches: matches.length, ...general };
}

function metricValue(metric: BadgeRuleType, metrics: PlayerMetrics): number {
  return metrics[metric] ?? 0;
}

type BadgeWithTiers = Awaited<ReturnType<typeof badgeRepository.findActiveByGroup>>[number];

function tierForValue(badge: BadgeWithTiers, current: number) {
  return badge.tiers.reduce<(typeof badge.tiers)[number] | null>(
    (unlocked, tier) => (current >= tier.thresholdValue ? tier : unlocked),
    null,
  );
}

function nextTier(badge: BadgeWithTiers, current: number) {
  return badge.tiers.find((tier) => current < tier.thresholdValue) ?? null;
}

function buildBadges(badges: BadgeWithTiers[], metrics: PlayerMetrics) {
  return badges.map((badge) => {
    const metric = badge.ruleType as BadgeRuleType;
    const current = metricValue(metric, metrics);
    const unlockedTier = tierForValue(badge, current);
    const next = nextTier(badge, current);
    const target = next?.thresholdValue ?? unlockedTier?.thresholdValue ?? badge.ruleThreshold;
    const progress = target > 0 ? Math.min(1, current / target) : 0;

    return {
      badgeId: badge.id,
      type: metric,
      scope: badge.scope,
      title: badge.name,
      description: badge.description ?? '',
      metric,
      target,
      current,
      progress: Number(progress.toFixed(2)),
      unlocked: unlockedTier !== null,
      tier: unlockedTier?.tier ?? null,
      nextTier: next?.tier ?? null,
    };
  });
}

async function buildIndividualStats(playerId: string, seasonId: string, groupId: string, matches: MatchDetail[]) {
  const player = await playerRepository.findById(playerId);

  if (!player || player.groupId !== groupId) {
    throw new NotFoundError('Jogador não encontrado na temporada');
  }

  const totals = {
    ...emptyTally(),
    J: player.legacyMatches,
    V: player.legacyWins,
    E: player.legacyDraws,
    D: player.legacyLosses,
    G: player.legacyGoals,
    A: player.legacyAssists,
  };
  // mvps/bestGoals/goalsConcededAsGk não existiam na fonte antiga → 0.
  // byTeam/sequence ficam só com dados ao vivo (fonte antiga não tem escalação).
  const metrics: PlayerMetrics = {
    goals: player.legacyGoals,
    assists: player.legacyAssists,
    matches: player.legacyMatches,
    wins: player.legacyWins,
    mvps: 0,
    bestGoals: 0,
    goalsConcededAsGk: 0,
  };
  const byTeam: Record<Team, IndividualTally> = {
    PRIMARY: emptyTally(),
    SECONDARY: emptyTally(),
  };
  const sequence: Array<{
    matchId: string;
    date: Date;
    team: Team;
    result: MatchResult;
    goals: number;
    assists: number;
  }> = [];

  for (const match of matches) {
    if (match.whiteScore === null || match.blackScore === null) {
      continue;
    }

    const entry = match.players.find((matchPlayer) => matchPlayer.playerId === playerId);
    if (!entry) {
      continue;
    }

    const team = entry.team as Team;
    const result = resultForTeam(team, match.whiteScore, match.blackScore);

    applyResult(totals, result);
    byTeam[team].matches += 1;
    byTeam[team].goals += entry.goals;
    byTeam[team].assists += entry.assists;

    if (result === 'V') {
      byTeam[team].wins += 1;
    } else if (result === 'E') {
      byTeam[team].draws += 1;
    } else {
      byTeam[team].losses += 1;
    }

    totals.goals += entry.goals;
    totals.assists += entry.assists;
    metrics.goals += entry.goals;
    metrics.assists += entry.assists;
    metrics.matches += 1;
    metrics.bestGoals = Math.max(metrics.bestGoals, entry.goals);
    metrics.goalsConcededAsGk += entry.goalsConcededAsGk;

    if (result === 'V') {
      metrics.wins += 1;
    }

    sequence.push({
      matchId: match.id,
      date: match.date,
      team,
      result,
      goals: entry.goals,
      assists: entry.assists,
    });
  }

  metrics.mvps = matches.filter((match) => match.mvpPlayerId === playerId).length;

  const badges = await badgeRepository.findActiveByGroup(groupId);

  return {
    id: player.id,
    name: player.name,
    nickname: player.nickname,
    avatarUrl: player.avatarUrl,
    position: player.position,
    type: player.type,
    level: player.level,
    totals: {
      ...totals,
      goalParticipations: totals.goals + totals.assists,
      mvps: metrics.mvps,
    },
    byTeam,
    sequence: sequence.slice(0, 5),
    achievements: buildBadges(badges, metrics),
  };
}

function buildPlayerSummaries(
  players: Awaited<ReturnType<typeof playerRepository.findManyByGroup>>,
  matches: MatchDetail[],
) {
  const rows = new Map(
    players.map((player) => [
      player.id,
      {
        player: {
          id: player.id,
          name: player.name,
          nickname: player.nickname,
          avatarUrl: player.avatarUrl,
          position: player.position,
          type: player.type,
          role: player.role,
          level: player.level,
        },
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
    const hasScore = match.whiteScore !== null && match.blackScore !== null;
    if (!hasScore) {
      continue;
    }

    for (const entry of match.players) {
      const row = rows.get(entry.playerId);
      if (!row) {
        continue;
      }

      const result = resultForTeam(entry.team as Team, match.whiteScore as number, match.blackScore as number);
      row.J += 1;
      row.G += entry.goals;
      row.A += entry.assists;

      if (result === 'V') {
        row.V += 1;
      } else if (result === 'E') {
        row.E += 1;
      } else {
        row.D += 1;
      }
    }
  }

  return [...rows.values()].sort(
    (left, right) =>
      right.V - left.V ||
      left.J - right.J ||
      right.G - left.G ||
      right.A - left.A ||
      left.player.name.localeCompare(right.player.name, 'pt-BR'),
  );
}

function buildGoalkeepers(
  players: Awaited<ReturnType<typeof playerRepository.findManyByGroup>>,
  matches: MatchDetail[],
) {
  const byPlayer = new Map(players.map((player) => [player.id, player]));
  const rows = new Map<
    string,
    {
      player: (typeof players)[number];
      matches: number;
      goalsConceded: number;
      byTeam: Record<Team, { matches: number; goalsConceded: number }>;
    }
  >();

  // Saldo legado (app anterior): total + split B/P. byTeam.matches desconhecido na fonte → 0.
  for (const player of players) {
    if (player.legacyGkMatches === 0 && player.legacyGkConceded === 0) {
      continue;
    }
    rows.set(player.id, {
      player,
      matches: player.legacyGkMatches,
      goalsConceded: player.legacyGkConceded,
      byTeam: {
        PRIMARY: { matches: 0, goalsConceded: player.legacyGkConcededPrimary },
        SECONDARY: { matches: 0, goalsConceded: player.legacyGkConcededSecondary },
      },
    });
  }

  for (const match of matches) {
    for (const entry of match.players) {
      if (!entry.isGoalkeeper) {
        continue;
      }

      const player = byPlayer.get(entry.playerId);
      if (!player) {
        continue;
      }

      const team = entry.team as Team;
      const row =
        rows.get(player.id) ??
        {
          player,
          matches: 0,
          goalsConceded: 0,
          byTeam: {
            PRIMARY: { matches: 0, goalsConceded: 0 },
            SECONDARY: { matches: 0, goalsConceded: 0 },
          },
        };

      row.matches += 1;
      row.goalsConceded += entry.goalsConcededAsGk;
      row.byTeam[team].matches += 1;
      row.byTeam[team].goalsConceded += entry.goalsConcededAsGk;
      rows.set(player.id, row);
    }
  }

  return [...rows.values()].sort(
    (left, right) =>
      left.goalsConceded - right.goalsConceded || left.player.name.localeCompare(right.player.name, 'pt-BR'),
  );
}

export async function getStats(query: StatsQuery) {
  const season = await resolveSeason(query.seasonId);
  const range = query.month ? monthRange(query.month) : undefined;
  const [matches, players] = await Promise.all([
    matchRepository.findFinishedBySeason(season.id, range),
    playerRepository.findManyByGroup(season.groupId),
  ]);

  const player = query.playerId
    ? await buildIndividualStats(query.playerId, season.id, season.groupId, matches)
    : null;

  return {
    season: toSeasonDto(season),
    month: query.month ?? null,
    general: buildGeneralStats(matches),
    player,
    players: buildPlayerSummaries(players, matches),
    goalkeepers: buildGoalkeepers(players, matches),
  };
}
