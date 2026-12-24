import { useMemo, useState, type ReactNode } from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { getTeamVisual } from '@/components/matches/TeamIdentity';
import { ComparativeCard } from '@/components/stats/ComparativeCard';
import { GoalkeepersCard } from '@/components/stats/GoalkeepersCard';
import { MyStatsCard } from '@/components/stats/MyStatsCard';
import { PlayersList } from '@/components/stats/PlayersList';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup, getMatches, getStats } from '@/lib/api';
import { formatMonthLabel } from '@/lib/format';
import { readableTeamColor, teamBorderColor } from '@/lib/team-color';

export function EstatisticasPage() {
  const [seasonId, setSeasonId] = useState('');
  const [month, setMonth] = useState('all');

  const group = useAsyncData(() => getActiveGroup(), []);
  const matches = useAsyncData(() => getMatches(seasonId || undefined), [seasonId]);

  const stats = useAsyncData(
    () =>
      getStats({
        seasonId: seasonId || undefined,
        month: month === 'all' ? undefined : month,
      }),
    [seasonId, month],
  );

  const seasons = group.data?.seasons ?? [];
  const activeSeason = seasons.find((season) => season.isActive);
  const selectedSeasonId = seasonId || activeSeason?.id || stats.data?.season.id || '';

  const monthOptions = useMemo(() => {
    const unique = new Map<string, string>();
    for (const match of matches.data?.matches ?? []) {
      const key = new Date(match.date).toISOString().slice(0, 7);
      unique.set(key, formatMonthLabel(key));
    }
    return [...unique.entries()].sort((left, right) => right[0].localeCompare(left[0]));
  }, [matches.data]);

  function handleSeasonChange(value: string) {
    setSeasonId(value);
    setMonth('all');
  }

  const groupData = group.data;
  const primary = getTeamVisual(groupData, 'PRIMARY');
  const secondary = getTeamVisual(groupData, 'SECONDARY');
  const general = stats.data?.general;
  const playerStats = stats.data?.player;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Estatísticas</h1>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <FilterSelect
          label="Temporada"
          color={primary.color}
          value={selectedSeasonId}
          onValueChange={handleSeasonChange}
          placeholder="Temporada"
        >
          {seasons.map((season) => (
            <SelectItem key={season.id} value={season.id}>
              {season.id === activeSeason?.id ? `Temporada ativa (${season.year})` : season.name}
            </SelectItem>
          ))}
        </FilterSelect>

        <FilterSelect
          label="Período"
          color={secondary.color}
          value={month}
          onValueChange={setMonth}
          placeholder="Período"
        >
          <SelectItem value="all">Todos os meses</SelectItem>
          {monthOptions.map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </FilterSelect>
      </div>

      {stats.loading && !stats.data ? <StatsSkeleton /> : null}

      {stats.error ? <ErrorState message={stats.error} onRetry={stats.reload} /> : null}

      {general ? <ComparativeCard general={general} group={groupData} /> : null}

      {playerStats ? <MyStatsCard stats={playerStats} group={groupData} /> : null}

      {stats.data ? <GoalkeepersCard goalkeepers={stats.data.goalkeepers} group={groupData} /> : null}

      {stats.data ? <PlayersList players={stats.data.players} /> : null}

      {!stats.loading && !stats.error && !playerStats ? (
        <EmptyState
          title="Sem estatísticas"
          description="Não encontramos um jogador para exibir as estatísticas individuais."
        />
      ) : null}
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  color: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  children: ReactNode;
};

function FilterSelect({ label, color, value, onValueChange, placeholder, children }: FilterSelectProps) {
  const { theme } = useTheme();

  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="size-1.5 rounded-full" style={{ backgroundColor: readableTeamColor(color, theme) }} />
        {label}
      </p>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger
          className="h-11 bg-card/80 px-3 text-sm"
          style={{ borderColor: teamBorderColor(color, theme) }}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
