import { ChevronDown, Crown, Goal, HandHelping } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/components/shared/DataState';
import { TeamCrest, TeamLabel, getTeamVisual } from '@/components/matches/TeamIdentity';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getMatch } from '@/lib/api';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Group, MatchPlayerEntry, MatchTeam } from '@/types/api';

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

type TeamLineupProps = {
  team: MatchTeam;
  group: Group | null;
  mvpPlayerId: string | null;
  antiMvpPlayerId: string | null;
};

function TeamLineup({ team, group, mvpPlayerId, antiMvpPlayerId }: TeamLineupProps) {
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
        <span className="text-lg font-black tabular-nums" style={{ color: visual.color }}>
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
              crownColor={group?.secondaryTeamColor ?? '#DAA520'}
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
    <li className={cn('flex items-center justify-between gap-1.5', isAntiMvp && 'opacity-60')}>
      <div className="flex min-w-0 items-center gap-1.5">
        <Avatar className={cn('size-5 shrink-0 border', isMvp ? 'border-primary/60' : 'border-border')}>
          {entry.player.avatarUrl ? <AvatarImage src={entry.player.avatarUrl} alt="" /> : null}
          <AvatarFallback className="bg-secondary text-[8px] font-bold">
            {getInitials(entry.player.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="flex min-w-0 items-center gap-1">
            <span className="truncate text-[10px] font-medium" title={entry.player.name}>
              {entry.player.name}
            </span>
            {isMvp ? <Crown className="size-2.5 shrink-0" style={{ color: crownColor }} aria-label="MVP" /> : null}
          </span>
          <span className="truncate text-[8px] font-medium uppercase tracking-wide text-muted-foreground">
            {entry.player.position}
            {entry.isGoalkeeper ? <span className="text-sky-300"> · GK</span> : null}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        {entry.goals > 0 ? (
          <span className="flex items-center gap-0.5 rounded bg-primary/15 px-1 py-0.5 text-[8px] font-bold text-primary" title="Gols">
            <Goal className="size-2.5" />x{entry.goals}
          </span>
        ) : null}
        {entry.assists > 0 ? (
          <span
            className="flex items-center gap-0.5 rounded bg-secondary px-1 py-0.5 text-[8px] font-bold text-muted-foreground"
            title="Assistências"
          >
            <HandHelping className="size-2.5" />x{entry.assists}
          </span>
        ) : null}
      </div>
    </li>
  );
}

function Chronicle({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border border-border/60 bg-background/40">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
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
