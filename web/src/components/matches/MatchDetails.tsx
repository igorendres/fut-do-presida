import { ChevronDown, CheckCircle2, Crown, Goal, HandHelping, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorState } from '@/components/shared/DataState';
import { TeamCrest, TeamLabel, getTeamVisual } from '@/components/matches/TeamIdentity';
import { VoteProgress } from '@/components/matches/VoteProgress';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { useAction } from '@/hooks/use-action';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatch, setMatchPresence } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { getInitials } from '@/lib/format';
import { readableTeamColor } from '@/lib/team-color';
import { cn } from '@/lib/utils';
import type { Group, MatchDetail, MatchPlayerEntry, MatchTeam, PlayerSummary } from '@/types/api';

type MatchDetailsProps = {
  matchId: string;
  group: Group | null;
};

export function MatchDetails({ matchId, group }: MatchDetailsProps) {
  const { data, loading, error, reload } = useAsyncData(() => getMatch(matchId), [matchId]);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-2 gap-3 p-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4">
      {data.status === 'OPEN' ? <PresencePanel match={data} onUpdated={reload} /> : null}
      {data.status === 'FINISHED' ? <VoteProgress matchId={matchId} /> : null}

      <div className="grid grid-cols-2 gap-3">
        <TeamLineup
          team={data.teams.PRIMARY}
          group={group}
          mvpPlayerId={data.mvpPlayer?.id ?? null}
          antiMvpPlayerId={data.antiMvpPlayer?.id ?? null}
        />
        <TeamLineup
          team={data.teams.SECONDARY}
          group={group}
          mvpPlayerId={data.mvpPlayer?.id ?? null}
          antiMvpPlayerId={data.antiMvpPlayer?.id ?? null}
        />
      </div>

      {data.chronicle ? <Chronicle text={data.chronicle} /> : null}
    </div>
  );
}

type PresencePanelProps = {
  match: MatchDetail;
  onUpdated: () => void;
};

// Confirmação/remoção de presença pelo próprio jogador, apenas com a partida OPEN.
function PresencePanel({ match, onUpdated }: PresencePanelProps) {
  const { player } = useAuth();
  const { run, pending } = useAction();

  const confirmed = Boolean(player && match.presence.some((entry) => entry.id === player.id));

  async function togglePresence() {
    if (!player) {
      return;
    }

    const result = await run(
      () => setMatchPresence(match.id, player.id, !confirmed),
      { successMessage: confirmed ? 'Presença removida.' : 'Presença confirmada.' },
    );

    if (result.ok) {
      notifyDataChanged();
      onUpdated();
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          <Users className="size-3.5" />
          Presença ({match.presence.length})
        </span>
        {player ? (
          <Button
            size="sm"
            variant={confirmed ? 'secondary' : 'default'}
            className="gap-1.5 px-3 text-[11px]"
            onClick={() => void togglePresence()}
            disabled={pending}
          >
            <UserCheck className="size-3.5" />
            {confirmed ? 'Presença confirmada — remover' : 'Confirmar presença'}
          </Button>
        ) : (
          <span className="text-[10px] text-muted-foreground">Faça login para confirmar</span>
        )}
      </div>

      {match.presence.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">Ninguém confirmou ainda.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {match.presence.map((entry: PlayerSummary) => (
            <li
              key={entry.id}
              className={cn(
                'flex items-center gap-1 rounded-full border border-border/70 bg-secondary/60 px-2 py-0.5 text-[10px] font-medium',
                entry.id === player?.id && 'border-primary/50 text-primary',
              )}
            >
              <CheckCircle2 className="size-3 text-success" />
              {entry.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type TeamLineupProps = {
  team: MatchTeam;
  group: Group | null;
  mvpPlayerId: string | null;
  antiMvpPlayerId: string | null;
};

function TeamLineup({ team, group, mvpPlayerId, antiMvpPlayerId }: TeamLineupProps) {
  const { theme } = useTheme();
  const players = [...team.players].sort(
    (left, right) =>
      Number(right.isGoalkeeper) - Number(left.isGoalkeeper) ||
      right.goals - left.goals ||
      right.assists - left.assists,
  );
  const visual = getTeamVisual(group, team.team);

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-1 border-b border-border/50 pb-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <TeamCrest group={group} team={team.team} className="size-5" />
          <TeamLabel group={group} team={team.team} className="truncate" />
        </div>
        <span className="text-lg font-black tabular-nums" style={{ color: readableTeamColor(visual.color, theme) }}>
          {team.score ?? '-'}
        </span>
      </div>

      {players.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">Escalação não informada.</p>
      ) : (
        <ul className="space-y-1.5">
          {players.map((entry) => (
            <LineupRow
              key={entry.id}
              entry={entry}
              isMvp={entry.player.id === mvpPlayerId}
              isAntiMvp={entry.player.id === antiMvpPlayerId}
              crownColor={readableTeamColor(group?.secondaryTeamColor ?? '#DAA520', theme)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

type LineupRowProps = {
  entry: MatchPlayerEntry;
  isMvp: boolean;
  isAntiMvp: boolean;
  crownColor: string;
};

function LineupRow({ entry, isMvp, isAntiMvp, crownColor }: LineupRowProps) {
  return (
    <li className={cn('flex min-w-0 flex-col gap-0.5', isAntiMvp && 'opacity-60')}>
      {/* Linha 1: avatar + nome + coroa — nome sempre com espaço para truncar. */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Avatar className={cn('size-5 shrink-0 border', isMvp ? 'border-primary/60' : 'border-border')}>
          {entry.player.avatarUrl ? <AvatarImage src={entry.player.avatarUrl} alt="" /> : null}
          <AvatarFallback className="bg-secondary text-[8px] font-bold">
            {getInitials(entry.player.name)}
          </AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-[11px] font-medium" title={entry.player.name}>
            {entry.player.name}
          </span>
          {isMvp ? <Crown className="size-3 shrink-0" style={{ color: crownColor }} aria-label="MVP" /> : null}
        </span>
      </div>

      {/* Linha 2: posição + badge GK + contadores x1/x3 — nada disputa largura com o nome. */}
      <div className="flex min-w-0 items-center justify-between gap-1 pl-[26px]">
        <span className="min-w-0 truncate text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
          {entry.player.position}
          {entry.isGoalkeeper ? <span className="text-tint-sky"> · GK</span> : null}
        </span>

        <span className="flex shrink-0 items-center gap-0.5">
          {entry.goals > 0 ? (
            <span
              className="flex items-center gap-0.5 rounded bg-primary/15 px-1 py-0.5 text-[9px] font-bold text-primary"
              title="Gols"
            >
              <Goal className="size-2.5" />x{entry.goals}
            </span>
          ) : null}
          {entry.assists > 0 ? (
            <span
              className="flex items-center gap-0.5 rounded bg-secondary px-1 py-0.5 text-[9px] font-bold text-muted-foreground"
              title="Assistências"
            >
              <HandHelping className="size-2.5" />x{entry.assists}
            </span>
          ) : null}
        </span>
      </div>
    </li>
  );
}

function Chronicle({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border border-border/60 bg-background/40">
      <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
        Crônica da pelada
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <p className="whitespace-pre-line border-t border-border/50 px-3 py-2 text-xs leading-relaxed text-foreground/80">
          {text}
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
