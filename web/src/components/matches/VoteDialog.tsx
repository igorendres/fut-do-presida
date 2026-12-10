import { Check, Loader2, Users, Vote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatch, submitMatchVote } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import type { MatchDetail, MatchPlayerEntry } from '@/types/api';

type StatLine = { goals: number; assists: number };

const NONE = 'none';

function lineupOf(match: MatchDetail): MatchPlayerEntry[] {
  return [...match.teams.PRIMARY.players, ...match.teams.SECONDARY.players];
}

function toStatMap(entries: MatchPlayerEntry[]): Record<string, StatLine> {
  return Object.fromEntries(entries.map((entry) => [entry.player.id, { goals: entry.goals, assists: entry.assists }]));
}

type VoteDialogProps = {
  matchId: string;
};

export function VoteDialog({ matchId }: VoteDialogProps) {
  const [open, setOpen] = useState(false);
  const [voterId, setVoterId] = useState('');
  const [mvpId, setMvpId] = useState('');
  const [antiMvpId, setAntiMvpId] = useState('');
  const [stats, setStats] = useState<Record<string, StatLine>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const { data, loading, error: loadError, reload } = useAsyncData(() => getMatch(matchId), [matchId], {
    enabled: open,
  });

  useEffect(() => {
    if (!data) {
      return;
    }

    const entries = lineupOf(data);
    setStats(toStatMap(entries));
    setVoterId(entries[0]?.player.id ?? '');
    setMvpId('');
    setAntiMvpId('');
    setError(null);
  }, [data]);

  const entries = data ? lineupOf(data) : [];
  const voter = entries.find((entry) => entry.player.id === voterId);
  const targets = entries.filter((entry) => entry.player.id !== voterId);
  const mvpOptions = targets.filter((entry) => entry.player.id !== antiMvpId);
  const antiMvpOptions = targets.filter((entry) => entry.player.id !== mvpId);

  function changeStat(playerId: string, field: keyof StatLine, raw: string) {
    const value = Math.max(0, Number.parseInt(raw, 10) || 0);
    setStats((current) => ({
      ...current,
      [playerId]: { ...(current[playerId] ?? { goals: 0, assists: 0 }), [field]: value },
    }));
  }

  async function handleSubmit() {
    if (!voterId) {
      setError('Selecione quem está votando.');
      return;
    }

    setPending(true);
    setError(null);

    try {
      await submitMatchVote(matchId, {
        voterPlayerId: voterId,
        mvpTargetId: mvpId || null,
        antiMvpTargetId: antiMvpId || null,
        players: entries.map((entry) => ({
          playerId: entry.player.id,
          goals: stats[entry.player.id]?.goals ?? 0,
          assists: stats[entry.player.id]?.assists ?? 0,
        })),
      });
      notifyDataChanged();
      setOpen(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Falha ao enviar voto');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Vote className="size-3.5" />
          Votar
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh]">
        <DialogHeader>
          <DialogTitle>Voto pós-partida</DialogTitle>
          <DialogDescription>
            Escolha o MVP, o pior da partida e confirme gols e assistências.
          </DialogDescription>
        </DialogHeader>

        {loading && !data ? (
          <div className="space-y-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : null}

        {loadError ? <ErrorState message={loadError} onRetry={reload} /> : null}

        {data && entries.length === 0 ? (
          <EmptyState
            title="Escalação não informada"
            description="A partida ainda não tem jogadores para receber votos."
            icon={Users}
          />
        ) : null}

        {data && entries.length > 0 ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Quem está votando</Label>
              <Select
                value={voterId}
                onValueChange={(value) => {
                  setVoterId(value);
                  setMvpId('');
                  setAntiMvpId('');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o jogador" />
                </SelectTrigger>
                <SelectContent>
                  {entries.map((entry) => (
                    <SelectItem key={entry.player.id} value={entry.player.id}>
                      {entry.player.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>MVP</Label>
                <Select value={mvpId || NONE} onValueChange={(value) => setMvpId(value === NONE ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="MVP" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Nenhum</SelectItem>
                    {mvpOptions.map((entry) => (
                      <SelectItem key={entry.player.id} value={entry.player.id}>
                        {entry.player.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Pior da partida</Label>
                <Select
                  value={antiMvpId || NONE}
                  onValueChange={(value) => setAntiMvpId(value === NONE ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pior" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Nenhum</SelectItem>
                    {antiMvpOptions.map((entry) => (
                      <SelectItem key={entry.player.id} value={entry.player.id}>
                        {entry.player.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Gols e assistências</Label>
                <span className="text-[11px] text-muted-foreground">{voter ? voter.player.name : '—'}</span>
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {entries.map((entry) => {
                  const line = stats[entry.player.id] ?? { goals: 0, assists: 0 };
                  return (
                    <div key={entry.player.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">{entry.player.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-muted-foreground">G</span>
                        <Input
                          type="number"
                          min={0}
                          value={line.goals}
                          onChange={(event) => changeStat(entry.player.id, 'goals', event.target.value)}
                          className="h-8 w-14 px-2 text-center text-xs"
                          aria-label={`Gols de ${entry.player.name}`}
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-muted-foreground">A</span>
                        <Input
                          type="number"
                          min={0}
                          value={line.assists}
                          onChange={(event) => changeStat(entry.player.id, 'assists', event.target.value)}
                          className="h-8 w-14 px-2 text-center text-xs"
                          aria-label={`Assistências de ${entry.player.name}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={pending || !data} className="gap-2">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Enviar voto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
