import { CalendarDays, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { PageHeader } from '@/components/shared/PageHeader';
import { MatchCard } from '@/components/matches/MatchCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAction } from '@/hooks/use-action';
import { useAsyncData } from '@/hooks/use-async-data';
import { createMatch, getActiveGroup, getMatches } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { todayInputValue } from '@/lib/format';

export function PartidasPage() {
  const navigate = useNavigate();
  const { player } = useAuth();
  const { run, pending } = useAction();
  const isAdmin = player?.role === 'ADMIN';
  const { data, loading, error, reload } = useAsyncData(() => getMatches(), []);
  const { data: group } = useAsyncData(() => getActiveGroup(), []);

  // Cria direto em rascunho e leva para a tela de edição.
  async function handleCreate() {
    const result = await run(
      () =>
        createMatch({
          date: `${todayInputValue()}T20:00:00-03:00`,
          location: 'Arena Fut do Presida',
        }),
      { successMessage: 'Partida criada.' },
    );

    if (result.ok) {
      notifyDataChanged();
      navigate(`/partidas/${result.data.id}`);
    }
  }

  return (
    <div>
      <PageHeader
        title="Partidas"
        description="Histórico da temporada"
        action={
          isAdmin ? (
            <Button size="sm" className="gap-1.5" onClick={() => void handleCreate()} disabled={pending}>
              <Plus className="size-4" />
              {pending ? 'Criando...' : 'Nova partida'}
            </Button>
          ) : null
        }
      />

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
          description={isAdmin ? 'Crie a primeira partida com o botão Nova partida.' : 'Ainda não há partidas.'}
        />
      ) : null}

      {data && data.matches.length > 0 ? (
        <div className="space-y-4">
          {data.matches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              season={data.season}
              group={group}
              onEdit={isAdmin ? () => navigate(`/partidas/${match.id}`) : undefined}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
