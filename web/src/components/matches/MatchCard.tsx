import { CheckCircle2, ChevronDown, Clock, Crown, ListChecks, Pencil, Users, Vote } from 'lucide-react';
import { useState } from 'react';
import { MatchDetails } from '@/components/matches/MatchDetails';
import { TeamCrest, TeamLabel } from '@/components/matches/TeamIdentity';
import { VoteBanner } from '@/components/matches/VoteBanner';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { formatMatchDate, formatMatchTime } from '@/lib/format';
import { readableTeamColor } from '@/lib/team-color';
import { cn } from '@/lib/utils';
import type { Group, MatchListItem, MatchStatus, Season, Team } from '@/types/api';

type MatchCardProps = {
  match: MatchListItem;
  season: Season;
  group: Group | null;
  onEdit?: () => void;
};

const STATUS_META: Record<MatchStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Rascunho', className: 'border-border bg-secondary text-muted-foreground' },
  OPEN: { label: 'Aberta', className: 'border-primary/30 bg-primary/10 text-primary' },
  FINISHED: { label: 'Votação aberta', className: 'border-warning/30 bg-warning/10 text-warning' },
  CLOSED: { label: 'Encerrada', className: 'border-destructive/30 bg-destructive/10 text-destructive' },
};

export function MatchCard({ match, season, group, onEdit }: MatchCardProps) {
  const [open, setOpen] = useState(false);
  const { theme } = useTheme();
  const statusMeta = STATUS_META[match.status];
  const hasScore = match.status === 'FINISHED' || match.status === 'CLOSED';
  const primaryColor = readableTeamColor(group?.primaryTeamColor ?? '#FFFFFF', theme);
  const secondaryColor = readableTeamColor(group?.secondaryTeamColor ?? '#DAA520', theme);

  return (
    <Card className="overflow-hidden bg-card/80">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {formatMatchDate(match.date)} <span className="text-border">•</span> {season.name}{' '}
          <span className="text-border">•</span> {match.location} {formatMatchTime(match.date)}
        </p>
        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Pencil className="size-3" />
            Editar
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-5">
        <TeamSide team="PRIMARY" group={group} />

        <div className="flex flex-col items-center gap-2">
          {hasScore ? (
            <>
              <div className="flex items-center gap-2">
                <span
                  className="text-4xl font-black leading-none tabular-nums"
                  style={{ color: primaryColor }}
                >
                  {match.whiteScore ?? 0}
                </span>
                <Badge className={cn('gap-1 px-2 py-0 text-[9px] font-bold uppercase tracking-wider', statusMeta.className)}>
                  {match.status === 'CLOSED' ? <CheckCircle2 className="size-2.5" /> : <Clock className="size-2.5" />}
                  {statusMeta.label}
                </Badge>
                <span
                  className="text-4xl font-black leading-none tabular-nums"
                  style={{ color: secondaryColor }}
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
              <div className="flex flex-col items-center gap-1">
                <Badge className={cn('gap-1 px-2.5 py-0 text-[9px] font-bold uppercase tracking-wider', statusMeta.className)}>
                  {match.status === 'DRAFT' ? <Clock className="size-2.5" /> : <Vote className="size-2.5" />}
                  {statusMeta.label}
                </Badge>
                {match.status === 'OPEN' ? (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                    <Users className="size-3" />
                    {match.presenceCount} confirmados
                  </span>
                ) : null}
              </div>
            </>
          )}
        </div>

        <TeamSide team="SECONDARY" group={group} align="right" />
      </div>

      <div className="flex items-center justify-center gap-1.5 border-t border-border/60 px-4 py-2">
        <Crown className="size-3.5" style={{ color: secondaryColor }} />
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">MVP</span>
        <span className="text-xs font-bold">{match.mvpPlayer?.name ?? 'A definir'}</span>
      </div>

      {/* Banner de stats: só em FINISHED e só para confirmados + escalados. */}
      {match.status === 'FINISHED' ? <VoteBanner matchId={match.id} /> : null}

      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center divide-x divide-border/60 border-t border-border/60">
          <CollapsibleTrigger className="flex flex-1 items-center justify-center gap-1 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
            <ListChecks className="size-3.5" />
            Escalação
            <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
          </CollapsibleTrigger>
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
