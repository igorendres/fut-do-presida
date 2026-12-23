import type { RankingRow, RankingSortBy } from '@/types/api';

type StatKey = 'J' | 'V' | 'G' | 'A';

function byDesc(key: StatKey, left: RankingRow, right: RankingRow): number {
  return right[key] - left[key];
}

function byName(left: RankingRow, right: RankingRow): number {
  return left.player.name.localeCompare(right.player.name, 'pt-BR');
}

// Mesmas regras do /api (server/src/services/ranking.service.ts).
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

/** Ordena cópia nova (não muta o array da resposta) e recalcula o rank. */
export function sortRankingRows(rows: readonly RankingRow[], sortBy: RankingSortBy): RankingRow[] {
  return [...rows]
    .sort(COMPARATORS[sortBy])
    .map((row, index) => (row.rank === index + 1 ? row : { ...row, rank: index + 1 }));
}
