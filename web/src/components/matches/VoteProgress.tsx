import { CheckCircle2, Clock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatchVotes } from '@/lib/api';
import type { PlayerSummary } from '@/types/api';

type VoteProgressProps = {
  matchId: string;
};

function ChipList({ players, tone }: { players: PlayerSummary[]; tone: 'done' | 'pending' }) {
  const done = tone === 'done';

  if (players.length === 0) {
    return <p className="text-[10px] text-muted-foreground">Ninguém ainda.</p>;
  }

  return (
    <ul className="flex flex-wrap gap-1.5">
      {players.map((player) => (
        <li
          key={player.id}
          className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
            done
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
        >
          {done ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
          {player.name}
        </li>
      ))}
    </ul>
  );
}

// Barra de pendência de submissão (FINISHED): quem já enviou e quem falta.
export function VoteProgress({ matchId }: VoteProgressProps) {
  const { data } = useAsyncData(() => getMatchVotes(matchId), [matchId]);

  if (!data) {
    return null;
  }

  const submitted = data.progress.submitted;
  const pending = data.progress.pending;
  const total = submitted.length + pending.length;
  const percent = total > 0 ? Math.round((submitted.length / total) * 100) : 0;

  return (
    <div className="space-y-2 rounded-xl border border-border/60 bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          Submissão de stats
        </span>
        <span className="text-[11px] font-bold tabular-nums text-foreground">
          {submitted.length}/{total} enviaram
        </span>
      </div>

      <Progress value={percent} aria-label={`${percent}% dos confirmados enviaram`} />

      <div className="space-y-1.5">
        <p className="text-[9px] font-bold uppercase tracking-wide text-emerald-400">Enviaram</p>
        <ChipList players={submitted} tone="done" />
      </div>

      <div className="space-y-1.5">
        <p className="text-[9px] font-bold uppercase tracking-wide text-amber-400">Pendentes</p>
        <ChipList players={pending} tone="pending" />
      </div>
    </div>
  );
}
