import type { MatchDetail } from '../repositories/match.repository.js';
import type * as playerRepository from '../repositories/player.repository.js';
import type { Team } from '../schemas/enums.js';

type PlayerRow = Awaited<ReturnType<typeof playerRepository.findManyByGroup>>[number];

export type GoalkeeperTeamStats = {
  matches: number;
  goalsConceded: number;
};

export type GoalkeeperRow = {
  player: PlayerRow;
  matches: number;
  goalsConceded: number;
  byTeam: Record<Team, GoalkeeperTeamStats>;
};

function emptyRow(player: PlayerRow): GoalkeeperRow {
  return {
    player,
    matches: 0,
    goalsConceded: 0,
    byTeam: {
      PRIMARY: { matches: 0, goalsConceded: 0 },
      SECONDARY: { matches: 0, goalsConceded: 0 },
    },
  };
}

/** Saldo de goleiros: legado (app anterior) + derivado de MatchPlayer. Ordenado por gols sofridos ASC. */
export function buildGoalkeepers(
  players: readonly PlayerRow[],
  matches: readonly MatchDetail[],
): GoalkeeperRow[] {
  const byPlayer = new Map(players.map((player) => [player.id, player]));
  const rows = new Map<string, GoalkeeperRow>();

  // Saldo legado: total + split B/P. byTeam.matches desconhecido na fonte → 0.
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
      const row = rows.get(player.id) ?? emptyRow(player);

      row.matches += 1;
      row.goalsConceded += entry.goalsConcededAsGk;
      row.byTeam[team].matches += 1;
      row.byTeam[team].goalsConceded += entry.goalsConcededAsGk;
      rows.set(player.id, row);
    }
  }

  return [...rows.values()].sort(
    (left, right) =>
      left.goalsConceded - right.goalsConceded ||
      left.player.name.localeCompare(right.player.name, 'pt-BR'),
  );
}
