import { Goal, Handshake, Scale, Shield, Swords, X, type LucideIcon } from 'lucide-react';
import { TeamCrest, getTeamVisual } from '@/components/matches/TeamIdentity';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { readableTeamColor } from '@/lib/team-color';
import { cn } from '@/lib/utils';
import type { Group, Team, TeamGeneral } from '@/types/api';

type ComparativeCardProps = {
  general: { matches: number } & Record<Team, TeamGeneral>;
  group: Group | null;
};

const METRICS: Array<{ key: keyof TeamGeneral; label: string; icon: LucideIcon }> = [
  { key: 'wins', label: 'Vitórias', icon: Swords },
  { key: 'draws', label: 'Empates', icon: Handshake },
  { key: 'losses', label: 'Derrotas', icon: X },
  { key: 'goalsFor', label: 'Gols Pró', icon: Goal },
  { key: 'goalsAgainst', label: 'Gols Contra', icon: Shield },
  { key: 'goalDiff', label: 'Saldo de Gols', icon: Scale },
];

export function ComparativeCard({ general, group }: ComparativeCardProps) {
  const { theme } = useTheme();
  const primary = getTeamVisual(group, 'PRIMARY');
  const secondary = getTeamVisual(group, 'SECONDARY');
  const primaryInk = readableTeamColor(primary.color, theme);
  const secondaryInk = readableTeamColor(secondary.color, theme);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Comparativo
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-1 pt-0">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-border/70 pb-2">
          <TeamHeading team="PRIMARY" group={group} />
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {general.matches} jogos
          </span>
          <TeamHeading team="SECONDARY" group={group} align="right" />
        </div>

        <div className="divide-y divide-border/50">
          {METRICS.map((metric) => (
            <div key={metric.key} className="grid grid-cols-[1fr_auto_1fr] items-center py-2">
              <span className="text-sm font-bold tabular-nums" style={{ color: primaryInk }}>
                {formatValue(general.PRIMARY[metric.key], metric.key === 'goalDiff')}
              </span>
              <span className="flex min-w-[104px] items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                <metric.icon className="size-3" />
                {metric.label}
              </span>
              <span className="text-right text-sm font-bold tabular-nums" style={{ color: secondaryInk }}>
                {formatValue(general.SECONDARY[metric.key], metric.key === 'goalDiff')}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TeamHeading({ team, group, align = 'left' }: { team: Team; group: Group | null; align?: 'left' | 'right' }) {
  const { theme } = useTheme();
  const visual = getTeamVisual(group, team);

  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', align === 'right' && 'flex-row-reverse')}>
      <TeamCrest group={group} team={team} className="size-4 shrink-0" />
      <span
        className="truncate text-[10px] font-bold uppercase tracking-wide"
        style={{ color: readableTeamColor(visual.color, theme) }}
      >
        {visual.name}
      </span>
    </div>
  );
}

function formatValue(value: number, signed: boolean) {
  return signed && value > 0 ? `+${value}` : `${value}`;
}
