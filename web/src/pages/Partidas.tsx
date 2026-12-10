import { CalendarDays } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { MatchCard } from '@/components/matches/MatchCard';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup, getMatches } from '@/lib/api';

export function PartidasPage() {
  const { data, loading, error, reload } = useAsyncData(() => getMatches(), []);
  const { data: group } = useAsyncData(() => getActiveGroup(), []);

  return (
    <>
      {loading && !data ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full" />
          ))}
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={reload} /> : null}

      {data && data.matches.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhuma partida na temporada"
          description="Crie a primeira partida na aba Configurações."
        />
      ) : null}

      {data && data.matches.length > 0 ? (
        <div className="space-y-4">
          {data.matches.map((match) => (
            <MatchCard key={match.id} match={match} season={data.season} group={group} />
          ))}
        </div>
      ) : null}
    </>
  );
}
