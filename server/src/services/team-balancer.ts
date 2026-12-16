import type { Team } from '../schemas/enums.js';

export type BalanceCandidate = {
  id: string;
  position: string;
  level: number;
};

export type BalancedAssignment = {
  playerId: string;
  team: Team;
};

const POSITION_ORDER: Record<string, number> = {
  GOL: 0,
  ZAG: 1,
  LAT: 2,
  VOL: 3,
  MEI: 4,
  ATA: 5,
};

type TeamState = {
  count: number;
  level: number;
};

type TeamStates = Record<Team, TeamState>;

function positionOrder(position: string): number {
  return POSITION_ORDER[position] ?? 99;
}

function compareCandidates(left: BalanceCandidate, right: BalanceCandidate): number {
  const byPosition = positionOrder(left.position) - positionOrder(right.position);
  if (byPosition !== 0) {
    return byPosition;
  }

  if (right.level !== left.level) {
    return right.level - left.level;
  }

  return left.id.localeCompare(right.id);
}

function pickTeam(states: TeamStates, limit: number): Team | null {
  const openTeams = (['PRIMARY', 'SECONDARY'] as const).filter((team) => states[team].count < limit);

  const first = openTeams.at(0);
  const second = openTeams.at(1);

  if (!first) {
    return null;
  }
  if (!second) {
    return first;
  }

  const firstState = states[first];
  const secondState = states[second];

  if (firstState.count !== secondState.count) {
    return firstState.count < secondState.count ? first : second;
  }

  if (firstState.level !== secondState.level) {
    return firstState.level <= secondState.level ? first : second;
  }

  return 'PRIMARY';
}

export function balanceTeams(candidates: BalanceCandidate[], teamSize?: number): BalancedAssignment[] {
  const limit = teamSize ?? Math.ceil(candidates.length / 2);
  const states: TeamStates = {
    PRIMARY: { count: 0, level: 0 },
    SECONDARY: { count: 0, level: 0 },
  };

  const sorted = [...candidates].sort(compareCandidates);
  const assignments: BalancedAssignment[] = [];

  for (const candidate of sorted) {
    const team = pickTeam(states, limit);
    if (!team) {
      break;
    }

    states[team].count += 1;
    states[team].level += candidate.level;
    assignments.push({ playerId: candidate.id, team });
  }

  return assignments;
}
