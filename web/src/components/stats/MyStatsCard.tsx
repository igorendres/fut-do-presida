import {
  BarChart3,
  Crown,
  Hand,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { getTeamVisual } from '@/components/matches/TeamIdentity';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Group, IndividualTally, PlayerAchievement, PlayerStats, Team } from '@/types/api';

type MyStatsCardProps = {
  stats: PlayerStats;
  group: Group | null;
};

const POSITION_STYLES: Record<string, string> = {
  GOL: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400',
  ZAG: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
  LAT: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  VOL: 'border-teal-500/30 bg-teal-500/10 text-teal-400',
  MEI: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  ATA: 'border-red-500/30 bg-red-500/10 text-red-400',
};

const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  ILUMINADO: Sparkles,
  ARTILHEIRO: Target,
  GARCOM: Hand,
  MURO: ShieldCheck,
  XERIFE: Shield,
  CRAQUE_DA_PELADA: Crown,
};

const RESULT_STYLES: Record<'V' | 'E' | 'D', string> = {
  V: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400',
  E: 'border-primary/40 bg-primary/15 text-primary',
  D: 'border-red-500/40 bg-red-500/15 text-red-400',
};

const TOTALS: Array<{ key: 'matches' | 'wins' | 'draws' | 'losses' | 'goals' | 'assists'; label: string }> = [
  { key: 'matches', label: 'J' },
  { key: 'wins', label: 'V' },
  { key: 'draws', label: 'E' },
  { key: 'losses', label: 'D' },
  { key: 'goals', label: 'G' },
  { key: 'assists', label: 'A' },
];

export function MyStatsCard({ stats, group }: MyStatsCardProps) {
  const seasonAchievements = stats.achievements.filter(
    (achievement) => achievement.scope === 'SEASON' && achievement.unlocked,
  );
  const careerAchievements = stats.achievements.filter((achievement) => achievement.scope === 'CAREER');

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-4 pt-4">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          <BarChart3 className="size-3.5" />
          Minhas estatísticas
        </p>

        <header className="flex items-center gap-3">
          <Avatar className="size-12 border border-border">
            {stats.avatarUrl ? <AvatarImage src={stats.avatarUrl} alt="" /> : null}
            <AvatarFallback className="bg-secondary text-sm font-bold">{getInitials(stats.name)}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black uppercase tracking-wide">{stats.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className={cn('px-1.5 py-0 text-[9px] font-bold', POSITION_STYLES[stats.position])}>
                {stats.position}
              </Badge>
              <Badge variant="muted" className="px-1.5 py-0 text-[9px]">
                {stats.type}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1">
            {TOTALS.map((item) => (
              <div key={item.key} className="min-w-7 rounded-lg bg-secondary/70 px-1 py-1 text-center">
                <p className="text-xs font-bold leading-none tabular-nums">{stats.totals[item.key]}</p>
                <p className="mt-0.5 text-[8px] font-semibold text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </header>

        <section className="grid grid-cols-2 gap-2">
          <TeamSplit team="PRIMARY" group={group} tally={stats.byTeam.PRIMARY} />
          <TeamSplit team="SECONDARY" group={group} tally={stats.byTeam.SECONDARY} />
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Últimas partidas</p>
            {stats.sequence.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma partida no período.</p>
            ) : (
              <div className="flex items-center gap-1.5">
                {[...stats.sequence].reverse().map((entry) => {
                  const visual = getTeamVisual(group, entry.team);
                  return (
                    <span
                      key={entry.matchId}
                      title={`${visual.name} · ${entry.goals}G ${entry.assists}A`}
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full border text-[9px] font-bold',
                        RESULT_STYLES[entry.result],
                      )}
                    >
                      {entry.result}
                    </span>
                  );
                })}
                <span className="ml-0.5 text-[9px] text-muted-foreground">→ recente</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5">
            <Crown className="size-3.5 text-primary" />
            <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">MVPs</span>
            <span className="text-xs font-black tabular-nums text-primary">×{stats.totals.mvps}</span>
          </div>
        </section>

        <section className="space-y-3">
          <AchievementGroup
            title="Temporada"
            achievements={seasonAchievements}
            emptyMessage="Nenhuma conquista nesta temporada ainda."
          />
          <AchievementGroup title="Carreira" achievements={careerAchievements} />
        </section>
      </CardContent>
    </Card>
  );
}

function TeamSplit({ team, group, tally }: { team: Team; group: Group | null; tally: IndividualTally }) {
  const visual = getTeamVisual(group, team);

  return (
    <div
      className="rounded-xl border px-2.5 py-2"
      style={{ borderColor: `${visual.color}40`, backgroundColor: `${visual.color}0d` }}
    >
      <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide" style={{ color: visual.color }}>
        <span className="size-1.5 rounded-full" style={{ backgroundColor: visual.color }} />
        {visual.name}
      </p>
      <p className="mt-1 text-[10px] font-medium tabular-nums text-muted-foreground">
        {tally.matches}J · {tally.wins}V · {tally.draws}E · {tally.losses}D · {tally.goals}G · {tally.assists}A
      </p>
    </div>
  );
}

function AchievementGroup({
  title,
  achievements,
  emptyMessage,
}: {
  title: string;
  achievements: PlayerAchievement[];
  emptyMessage?: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{title}</p>
      {achievements.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyMessage ?? 'Nenhuma conquista registrada.'}</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {achievements.map((achievement) => (
            <AchievementRow key={`${achievement.scope}-${achievement.badgeId}`} achievement={achievement} />
          ))}
        </div>
      )}
    </div>
  );
}

function AchievementRow({ achievement }: { achievement: PlayerAchievement }) {
  const Icon = ACHIEVEMENT_ICONS[achievement.type] ?? Trophy;
  const percent = Math.round(achievement.progress * 100);

  return (
    <div
      className={cn(
        'rounded-xl border p-2.5',
        achievement.unlocked ? 'border-primary/30 bg-primary/5' : 'border-border bg-secondary/30',
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-full',
            achievement.unlocked ? 'bg-primary/15 text-primary' : 'bg-secondary text-muted-foreground',
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-bold">{achievement.title}</p>
            <span className="shrink-0 text-[10px] font-semibold tabular-nums text-muted-foreground">
              {Math.min(achievement.current, achievement.target)}/{achievement.target}
            </span>
          </div>
          <Progress value={percent} className="mt-1.5 h-1.5" />
        </div>
      </div>
    </div>
  );
}
