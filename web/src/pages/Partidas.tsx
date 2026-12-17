import { CalendarDays, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { PageHeader } from '@/components/shared/PageHeader';
import { MatchCard } from '@/components/matches/MatchCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { createMatch, getActiveGroup, getMatches } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { todayInputValue } from '@/lib/format';

export function PartidasPage() {
  const navigate = useNavigate();
  const { player } = useAuth();
  const isAdmin = player?.role === 'ADMIN';
  const { data, loading, error, reload } = useAsyncData(() => getMatches(), []);
  const { data: group } = useAsyncData(() => getActiveGroup(), []);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Cria direto em rascunho e leva para a tela de edição.
  async function handleCreate() {
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createMatch({
        date: `${todayInputValue()}T20:00:00-03:00`,
        location: 'Arena Fut do Presida',
      });
      notifyDataChanged();
      navigate(`/partidas/${created.id}`);
    } catch (createError_) {
      setCreateError(createError_ instanceof Error ? createError_.message : 'Não foi possível criar a partida');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Partidas"
        description="Histórico da temporada"
        action={
          isAdmin ? (
            <Button size="sm" className="gap-1.5" onClick={handleCreate} disabled={creating}>
              <Plus className="size-4" />
              {creating ? 'Criando...' : 'Nova partida'}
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
      {createError ? <p className="mb-3 text-sm font-medium text-destructive">{createError}</p> : null}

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
