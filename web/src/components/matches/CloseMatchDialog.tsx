import { AlertTriangle, Crown, Loader2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatchVotes, updateMatchStatus } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import type { MatchDetail, VoteTallyEntry } from '@/types/api';

type CloseMatchDialogProps = {
  matchId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClosed: (updated: MatchDetail) => void;
};

const NONE = 'none';

// Empate = topo com mesmo nº de votos entre 2+ jogadores. Sem desempate automático.
function tiedPlayers(tally: VoteTallyEntry[]): VoteTallyEntry[] {
  const top = tally.at(0);
  if (!top || top.votes === 0) {
    return [];
  }
  const tied = tally.filter((entry) => entry.votes === top.votes);
  return tied.length > 1 ? tied : [];
}

function TallyList({ title, icon, tally, tiedIds }: {
  title: string;
  icon: 'mvp' | 'anti';
  tally: VoteTallyEntry[];
  tiedIds: string[];
}) {
  if (tally.length === 0) {
    return (
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{title}</p>
        <p className="text-[11px] text-muted-foreground">Nenhum voto registrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        {icon === 'mvp' ? <Crown className="size-3" /> : <Trophy className="size-3" />}
        {title}
      </p>
      <ul className="space-y-1">
        {tally.map((entry, index) => {
          const tied = tiedIds.includes(entry.player.id);
          return (
            <li
              key={entry.player.id}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                tied ? 'border-amber-500/50 bg-amber-500/10' : 'border-border bg-secondary/30'
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="w-4 shrink-0 text-center text-[10px] font-bold tabular-nums text-muted-foreground">
                  {index + 1}º
                </span>
                <span className="truncate font-medium">{entry.player.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                {tied ? (
                  <span className="flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                    <AlertTriangle className="size-2.5" />
                    Empate
                  </span>
                ) : null}
                <span className="font-bold tabular-nums">{entry.votes} votos</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Modal de fechamento (FINISHED -> CLOSED): consolida os votos e, em empate,
// obriga o Admin a escolher o vencedor antes de encerrar.
export function CloseMatchDialog({ matchId, open, onOpenChange, onClosed }: CloseMatchDialogProps) {
  const votesQuery = useAsyncData(() => getMatchVotes(matchId), [matchId], { enabled: open });
  const [mvpChoice, setMvpChoice] = useState('');
  const [antiChoice, setAntiChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tally = votesQuery.data?.tally;
  const mvpTied = tiedPlayers(tally?.mvp ?? []);
  const antiTied = tiedPlayers(tally?.anti ?? []);
  const mvpTieIds = mvpTied.map((entry) => entry.player.id);
  const antiTieIds = antiTied.map((entry) => entry.player.id);

  // Ao reabrir/recarregar, escolhas de empate ficam pendentes de novo.
  useEffect(() => {
    setMvpChoice('');
    setAntiChoice('');
    setError(null);
  }, [votesQuery.data]);

  const waitingTie = (mvpTieIds.length > 0 && !mvpChoice) || (antiTieIds.length > 0 && !antiChoice);
  const loading = votesQuery.loading && !votesQuery.data;

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      const updated = await updateMatchStatus(matchId, 'CLOSED', {
        mvpPlayerId: mvpTieIds.length > 0 ? mvpChoice : null,
        antiMvpPlayerId: antiTieIds.length > 0 ? antiChoice : null,
      });
      notifyDataChanged();
      onClosed(updated);
      onOpenChange(false);
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : 'Não foi possível encerrar a partida');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Encerrar partida</DialogTitle>
          <DialogDescription>
            Confira a consolidação dos votos. Após o encerramento a janela fecha e os dados vão para as telas
            principais.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : null}

        {votesQuery.error ? <p className="text-sm text-destructive">{votesQuery.error}</p> : null}

        {votesQuery.data ? (
          <div className="space-y-4">
            <TallyList title="MVP" icon="mvp" tally={tally?.mvp ?? []} tiedIds={mvpTieIds} />

            {mvpTieIds.length > 0 ? (
              <div className="space-y-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5">
                <Label className="text-amber-300">
                  Empate no MVP — escolha o vencedor (obrigatório)
                </Label>
                <Select value={mvpChoice || NONE} onValueChange={(value) => setMvpChoice(value === NONE ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o MVP da partida" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Selecione...</SelectItem>
                    {mvpTied.map((entry) => (
                      <SelectItem key={entry.player.id} value={entry.player.id}>
                        {entry.player.name} ({entry.votes} votos)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <TallyList title="MVP Inverso (pior da partida)" icon="anti" tally={tally?.anti ?? []} tiedIds={antiTieIds} />

            {antiTieIds.length > 0 ? (
              <div className="space-y-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5">
                <Label className="text-amber-300">
                  Empate no MVP Inverso — escolha o vencedor (obrigatório)
                </Label>
                <Select
                  value={antiChoice || NONE}
                  onValueChange={(value) => setAntiChoice(value === NONE ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o pior da partida" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Selecione...</SelectItem>
                    {antiTied.map((entry) => (
                      <SelectItem key={entry.player.id} value={entry.player.id}>
                        {entry.player.name} ({entry.votes} votos)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={busy || loading || waitingTie} className="gap-2">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {waitingTie ? 'Resolva os empates' : 'Encerrar partida'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
