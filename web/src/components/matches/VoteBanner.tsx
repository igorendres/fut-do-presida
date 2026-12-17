import { CheckCircle2, Send } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { VoteDialog } from '@/components/matches/VoteDialog';
import { Button } from '@/components/ui/button';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatch, getMatchVotes } from '@/lib/api';

type VoteBannerProps = {
  matchId: string;
};

// Banner de stats/votos: só para confirmados + escalados em partida FINISHED.
// Após enviar, vira "stats enviados". Partida CLOSED não mostra nada.
export function VoteBanner({ matchId }: VoteBannerProps) {
  const { player } = useAuth();
  const matchQuery = useAsyncData(() => getMatch(matchId), [matchId]);
  const votesQuery = useAsyncData(() => getMatchVotes(matchId), [matchId]);

  const match = matchQuery.data;

  if (!player || !match || match.status !== 'FINISHED') {
    return null;
  }

  // Elegível = confirmado + escalado (regra estrita, sem fallback).
  const confirmed = match.presence.some((entry) => entry.id === player.id);
  const lined = [...match.teams.PRIMARY.players, ...match.teams.SECONDARY.players].some(
    (entry) => entry.player.id === player.id,
  );

  if (!confirmed || !lined) {
    return null;
  }

  const hasVoted = votesQuery.data?.viewerHasVoted ?? false;

  if (hasVoted) {
    return (
      <div className="flex items-center gap-2 border-t border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5">
        <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
        <p className="text-[11px] font-semibold leading-tight text-emerald-400">
          Stats enviados — seus votos, gols e assistências já foram registrados.
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 border-t border-amber-500/30 bg-amber-500/10 px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <Send className="size-4 shrink-0 text-amber-400" />
        <p className="text-[11px] font-semibold leading-tight text-amber-300">
          Partida terminada: envie seus stats — voto (MVP/pior), gols e assistências.
        </p>
      </div>

      <VoteDialog
        matchId={matchId}
        trigger={
          <Button size="sm" className="h-7 shrink-0 gap-1 px-2.5 text-[10px] font-bold uppercase">
            <Send className="size-3" />
            Enviar
          </Button>
        }
      />
    </div>
  );
}
