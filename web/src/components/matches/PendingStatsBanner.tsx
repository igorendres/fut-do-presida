import { Send } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { VoteDialog } from '@/components/matches/VoteDialog';
import { Button } from '@/components/ui/button';
import { useAsyncData } from '@/hooks/use-async-data';
import { getPendingMatches } from '@/lib/api';
import { formatMatchDate, formatMatchTime } from '@/lib/format';

// Tela principal: avisa partidas FINISHED com stats pendentes do usuário e
// abre o envio (MVP, MVP inverso, gols e assistências) direto do banner.
export function PendingStatsBanner() {
  const { player } = useAuth();
  const { data } = useAsyncData(() => getPendingMatches(), []);

  if (!player || !data || data.matches.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
      <div className="flex items-center gap-2">
        <Send className="size-4 shrink-0 text-amber-400" />
        <p className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
          {data.matches.length === 1
            ? 'Partida aguardando seus stats'
            : `${data.matches.length} partidas aguardando seus stats`}
        </p>
      </div>

      <p className="text-[11px] leading-tight text-amber-200/80">
        Envie voto de MVP, MVP inverso (pior da partida), gols e assistências.
      </p>

      <ul className="space-y-1.5">
        {data.matches.map((match) => (
          <li
            key={match.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-background/50 px-2.5 py-1.5"
          >
            <span className="min-w-0 truncate text-[11px] font-medium text-foreground">
              {formatMatchDate(match.date)} · {formatMatchTime(match.date)} — {match.location}
            </span>
            <VoteDialog
              matchId={match.id}
              trigger={
                <Button size="sm" className="h-7 shrink-0 gap-1 px-2.5 text-[10px] font-bold uppercase">
                  <Send className="size-3" />
                  Enviar
                </Button>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
