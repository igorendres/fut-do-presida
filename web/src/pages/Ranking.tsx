import { Crown, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PendingStatsBanner } from '@/components/matches/PendingStatsBanner';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { GoalkeepersCard } from '@/components/stats/GoalkeepersCard';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup, getRanking } from '@/lib/api';
import { getInitials } from '@/lib/format';
import { sortRankingRows } from '@/lib/ranking-sort';
import { cn } from '@/lib/utils';
import type { RankingSortBy } from '@/types/api';

const SORT_TABS: Array<{ value: RankingSortBy; label: string; column: 'V' | 'G' | 'A' }> = [
  { value: 'wins', label: 'Vitórias', column: 'V' },
  { value: 'goals', label: 'Gols', column: 'G' },
  { value: 'assists', label: 'Assistências', column: 'A' },
];

const STAT_COLUMNS = ['J', 'V', 'E', 'D', 'G', 'A'] as const;

export function RankingPage() {
  const [focus, setFocus] = useState<RankingSortBy>('wins');
  const { data, loading, error, reload } = useAsyncData(() => getRanking(), []);
  const group = useAsyncData(() => getActiveGroup(), []);

  // Sort local: troca de aba instantânea, sem refetch (rank recalculado).
  const players = useMemo(() => sortRankingRows(data?.players ?? [], focus), [data, focus]);

  const activeColumn = SORT_TABS.find((tab) => tab.value === focus)?.column ?? 'V';

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Ranking</h1>
      <PendingStatsBanner />

      <Tabs value={focus} onValueChange={(value) => setFocus(value as RankingSortBy)}>
        <TabsList className="w-full rounded-xl border-border bg-card/80">
          {SORT_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="rounded-lg text-xs data-[state=active]:border data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:text-foreground sm:text-sm"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {loading && !data ? <RankingSkeleton /> : null}
      {error ? <ErrorState message={error} onRetry={reload} /> : null}

      {data && players.length === 0 ? (
        <EmptyState
          title="Nenhum jogador no ranking"
          description="Finalize partidas para calcular o ranking da temporada."
          icon={Trophy}
        />
      ) : null}

      {data && players.length > 0 ? (
        <Table className="text-xs">
          <TableHeader>
            <TableRow className="border-border/80 hover:bg-transparent">
              <TableHead className="h-9 w-[56%] px-0 text-left sm:w-auto">
                <span className="flex items-center gap-1.5 text-[11px] font-medium normal-case tracking-normal text-muted-foreground">
                  <Crown className="size-3.5" style={{ color: 'var(--team-secondary-ink, #DAA520)' }} aria-hidden />
                  <span className="truncate">MVP da última partida</span>
                </span>
              </TableHead>
              {STAT_COLUMNS.map((column) => (
                <TableHead
                  key={column}
                  className={cn(
                    'relative h-9 w-5 px-0 text-center text-[10px] font-semibold sm:w-8 sm:text-xs',
                    column === activeColumn
                      ? 'text-foreground after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[var(--medal-1)]'
                      : 'text-muted-foreground',
                  )}
                >
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {players.map((row) => (
              <TableRow key={row.player.id} className="border-border/50 hover:bg-muted/60">
                <TableCell className="max-w-0 px-0 py-2">
                  <div className="flex items-center gap-2">
                    <RankBadge rank={row.rank} />
                    <Avatar className="size-6 shrink-0 border border-border/80 sm:size-7">
                      {row.player.avatarUrl ? <AvatarImage src={row.player.avatarUrl} alt="" /> : null}
                      <AvatarFallback className="bg-secondary text-[9px] font-bold">
                        {getInitials(row.player.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="truncate text-[12px] font-semibold uppercase tracking-wide sm:text-[13px]">
                        {row.player.name}
                      </span>
                      {row.isLastMatchMvp ? (
                        <Crown
                          className="size-3 shrink-0"
                          style={{ color: 'var(--team-secondary-ink, #DAA520)' }}
                          aria-label="MVP da última partida"
                        />
                      ) : null}
                      <PositionTag position={row.player.position} />
                    </span>
                  </div>
                </TableCell>

                {STAT_COLUMNS.map((column) => (
                  <StatCell
                    key={column}
                    value={row[column]}
                    active={column === activeColumn}
                  />
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}

      {data && data.goalkeepers.length > 0 ? (
        <GoalkeepersCard goalkeepers={data.goalkeepers} group={group.data} />
      ) : null}
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <Trophy
        className="size-4 shrink-0 sm:size-[18px]"
        style={{ color: `var(--medal-${rank})` }}
        aria-label={`${rank}º lugar`}
      />
    );
  }

  return (
    <span className="w-4 shrink-0 text-center text-[11px] font-semibold tabular-nums text-muted-foreground sm:text-xs">
      {rank}
    </span>
  );
}

function PositionTag({ position }: { position: string }) {
  return (
    <span className="shrink-0 rounded bg-muted px-1 py-px text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
      {position}
    </span>
  );
}

function StatCell({ value, active }: { value: number; active: boolean }) {
  return (
    <TableCell
      className={cn(
        'w-5 px-0 text-center text-[11px] tabular-nums sm:w-8 sm:text-xs',
        active ? 'bg-muted font-bold text-foreground' : 'font-medium text-foreground/75',
      )}
    >
      {value}
    </TableCell>
  );
}

function RankingSkeleton() {
  return (
    <div className="space-y-3 pt-2">
      {Array.from({ length: 10 }).map((_, index) => (
        <div key={index} className="flex items-center gap-2">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="ml-auto h-3.5 w-28" />
        </div>
      ))}
    </div>
  );
}
