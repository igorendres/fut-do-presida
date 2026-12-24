import { Hand } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { getTeamVisual } from '@/components/matches/TeamIdentity';
import { Card, CardContent } from '@/components/ui/card';
import { readableTeamColor, teamBackgroundColor, teamBorderColor } from '@/lib/team-color';
import type { GoalkeeperStats, Group } from '@/types/api';

type GoalkeepersCardProps = {
  goalkeepers: GoalkeeperStats[];
  group: Group | null;
};

export function GoalkeepersCard({ goalkeepers, group }: GoalkeepersCardProps) {
  const primary = getTeamVisual(group, 'PRIMARY');
  const secondary = getTeamVisual(group, 'SECONDARY');
  const primaryInitial = initialOf(primary.name, 'B');
  const secondaryInitial = initialOf(secondary.name, 'P');

  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        <Hand className="size-3.5" aria-hidden />
        Goleiros
      </h2>

      <Card>
        <CardContent>
          {goalkeepers.length === 0 ? (
            <p className="py-2 text-center text-xs text-muted-foreground">
              Nenhum goleiro registrado no período.
            </p>
          ) : (
            <div className="divide-y divide-border/50">
              {goalkeepers.map((goalkeeper) => (
                <div
                  key={goalkeeper.player.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{goalkeeper.player.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Pill
                        label={primaryInitial}
                        value={goalkeeper.byTeam.PRIMARY.goalsConceded}
                        color={primary.color}
                        teamName={primary.name}
                      />
                      <Pill
                        label={secondaryInitial}
                        value={goalkeeper.byTeam.SECONDARY.goalsConceded}
                        color={secondary.color}
                        teamName={secondary.name}
                      />
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black tabular-nums">{goalkeeper.goalsConceded}</p>
                    <p className="text-[9px] font-medium text-muted-foreground">{goalkeeper.matches}J</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

type PillProps = {
  label: string;
  value: number;
  color: string;
  teamName: string;
};

function Pill({ label, value, color, teamName }: PillProps) {
  const { theme } = useTheme();

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold tabular-nums"
      style={{
        borderColor: teamBorderColor(color, theme),
        backgroundColor: teamBackgroundColor(color, theme),
        color: readableTeamColor(color, theme),
      }}
      title={`${teamName}: ${value} gols sofridos`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </span>
  );
}

function initialOf(name: string, fallback: string) {
  const first = name.trim().charAt(0);
  return first ? first.toUpperCase() : fallback;
}
