import type { Team } from '../schemas/enums.js';

export type MatchResult = 'V' | 'E' | 'D';

export function resultForTeam(team: Team, whiteScore: number, blackScore: number): MatchResult {
  if (whiteScore === blackScore) {
    return 'E';
  }

  const primaryWon = whiteScore > blackScore;
  const teamWon = team === 'PRIMARY' ? primaryWon : !primaryWon;
  return teamWon ? 'V' : 'D';
}
