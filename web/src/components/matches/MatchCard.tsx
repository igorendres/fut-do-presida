import { CheckCircle2, ChevronDown, Clock, Crown, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { MatchDetails } from '@/components/matches/MatchDetails';
import { TeamCrest, TeamLabel } from '@/components/matches/TeamIdentity';
import { VoteDialog } from '@/components/matches/VoteDialog';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { formatMatchDate, formatMatchTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Group, MatchListItem, Season, Team } from '@/types/api';

type MatchCardProps = {
  match: MatchListItem;
  season: Season;
  group: Group | null;
};

export function MatchCard({ match, season, group }: MatchCardProps) {
  const [open, setOpen] = useState(false);
  const isFinished = match.status === 'FINISHED';

  return (
    <Card className="overflow-hidden bg-card/80">
      <p className="border-b border-border/60 px-4 py-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {formatMatchDate(match.date)} <span className="text-border">•</span> {season.name}{' '}
        <span className="text-border">•</span> {match.location} {formatMatchTime(match.date)}
      </p>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-5">
        <TeamSide team="PRIMARY" group={group} />

        <div className="flex flex-col items-center gap-2">
          {isFinished ? (
            <>
              <div className="flex items-center gap-2">
                <span
                  className="text-4xl font-black leading-none tabular-nums"
                  style={{ color: group?.primaryTeamColor ?? '#FFFFFF' }}
                >
                  {match.whiteScore ?? 0}
                </span>
                <Badge className="gap-1 border-red-500/30 bg-red-500/15 px-2 py-0 text-[9px] font-bold uppercase tracking-wider text-red-400">
                  <CheckCircle2 className="size-2.5" />
                  Encerrada
                </Badge>
                <span
                  className="text-4xl font-black leading-none tabular-nums"
                  style={{ color: group?.secondaryTeamColor ?? '#DAA520' }}
                >
                  {match.blackScore ?? 0}
                </span>
              </div>
              {match.chronicle ? (
                <span className="max-w-[150px] truncate text-[10px] text-muted-foreground">{match.chronicle}</span>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-2xl font-black leading-none tracking-tight text-muted-foreground">VS</p>
              <Badge variant="gold" className="gap-1 px-2.5 py-0 text-[9px] font-bold uppercase tracking-wider">
                <Clock className="size-2.5" />
                Agendada
              </Badge>
            </>
          )}
        </div>

        <TeamSide team="SECONDARY" group={group} align="right" />
      </div>

      <div className="flex items-center justify-center gap-1.5 border-t border-border/60 px-4 py-2">
        <Crown className="size-3.5" style={{ color: group?.secondaryTeamColor ?? '#DAA520' }} />
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">MVP</span>
        <span className="text-xs font-bold">{match.mvpPlayer?.name ?? 'A definir'}</span>
      </div>

      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center divide-x divide-border/60 border-t border-border/60">
          <CollapsibleTrigger className="flex flex-1 items-center justify-center gap-1 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
            <ListChecks className="size-3.5" />
            Escalação
            <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
          </CollapsibleTrigger>
          {isFinished ? (
            <div className="flex items-center px-2">
              <VoteDialog matchId={match.id} />
            </div>
          ) : null}
        </div>

        <CollapsibleContent>{open ? <MatchDetails matchId={match.id} group={group} /> : null}</CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

type TeamSideProps = {
  team: Team;
  group: Group | null;
  align?: 'left' | 'right';
};

function TeamSide({ team, group, align = 'left' }: TeamSideProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', align === 'right' ? 'items-end text-right' : 'items-start')}>
      <TeamCrest group={group} team={team} className="size-11" />
      <TeamLabel group={group} team={team} />
    </div>
  );
}
