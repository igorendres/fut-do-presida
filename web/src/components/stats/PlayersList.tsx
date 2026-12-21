import { ChevronDown, Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StatsPlayerSummary } from '@/types/api';

type PlayersListProps = {
  players: StatsPlayerSummary[];
};

const LEGEND = [
  { short: 'J', label: 'Jogos', className: 'text-muted-foreground' },
  { short: 'V', label: 'Vitórias', className: 'text-success' },
  { short: 'E', label: 'Empates', className: 'text-primary' },
  { short: 'D', label: 'Derrotas', className: 'text-destructive' },
  { short: 'G', label: 'Gols', className: 'text-tint-sky' },
  { short: 'A', label: 'Assistências', className: 'text-tint-violet' },
];

const POSITION_STYLES: Record<string, string> = {
  GOL: 'border-tint-yellow/30 bg-tint-yellow/10 text-tint-yellow',
  ZAG: 'border-tint-sky/30 bg-tint-sky/10 text-tint-sky',
  LAT: 'border-success/30 bg-success/10 text-success',
  VOL: 'border-tint-teal/30 bg-tint-teal/10 text-tint-teal',
  MEI: 'border-tint-violet/30 bg-tint-violet/10 text-tint-violet',
  ATA: 'border-destructive/30 bg-destructive/10 text-destructive',
};

export function PlayersList({ players }: PlayersListProps) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const term = normalize(deferredQuery.trim());
    if (!term) {
      return players;
    }
    return players.filter(
      (row) => normalize(row.player.name).includes(term) || normalize(row.player.nickname ?? '').includes(term),
    );
  }, [players, deferredQuery]);

  return (
    <Card>
      <CardContent className="space-y-3 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar jogador..."
            className="h-10 pl-9"
            aria-label="Buscar jogador"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1">
          {LEGEND.map((item, index) => (
            <span key={item.short} className="text-[9px] font-medium text-muted-foreground">
              <span className={cn('font-black', item.className)}>{item.short}</span>
              {item.label}
              {index < LEGEND.length - 1 ? <span className="ml-2 text-border">·</span> : null}
            </span>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Nenhum jogador encontrado.</p>
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map((row) => (
              <PlayerRow
                key={row.player.id}
                row={row}
                expanded={row.player.id === expandedId}
                onToggle={() =>
                  setExpandedId((current) => (current === row.player.id ? null : row.player.id))
                }
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PlayerRow({ row, expanded, onToggle }: { row: StatsPlayerSummary; expanded: boolean; onToggle: () => void }) {
  const summary = `${row.J}J · ${row.V}V · ${row.E}E · ${row.D}D · ${row.G}G · ${row.A}A`;
  const winRate = row.J > 0 ? Math.round((row.V / row.J) * 100) : 0;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2.5 py-2 text-left transition-colors hover:bg-muted/60"
      >
        <Avatar className="size-7 shrink-0 border border-border">
          {row.player.avatarUrl ? <AvatarImage src={row.player.avatarUrl} alt="" /> : null}
          <AvatarFallback className="bg-secondary text-[9px] font-bold">{getInitials(row.player.name)}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold uppercase tracking-wide">{row.player.name}</p>
          <p className="truncate text-[9px] tabular-nums text-muted-foreground">{summary}</p>
        </div>

        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', expanded && 'rotate-180')} />
      </button>

      {expanded ? (
        <div className="space-y-3 pb-3 pl-9 pr-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className={cn('px-1.5 py-0 text-[9px] font-bold', POSITION_STYLES[row.player.position])}>
              {row.player.position}
            </Badge>
            <Badge variant="muted" className="px-1.5 py-0 text-[9px]">
              {row.player.type}
            </Badge>
            {row.player.role === 'ADMIN' ? (
              <Badge variant="gold" className="px-1.5 py-0 text-[9px]">
                ADMIN
              </Badge>
            ) : null}
            <span className="text-[9px] text-muted-foreground">Nível {row.player.level}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[9px] text-muted-foreground">
              <span>Aproveitamento</span>
              <span className="font-bold text-foreground">{winRate}%</span>
            </div>
            <Progress value={winRate} className="h-1.5" />
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <Metric label="Gols/J" value={perMatch(row.G, row.J)} />
            <Metric label="Assist/J" value={perMatch(row.A, row.J)} />
            <Metric label="G+A" value={String(row.G + row.A)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-secondary/60 px-1 py-1.5">
      <p className="text-xs font-bold tabular-nums">{value}</p>
      <p className="text-[8px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}

function perMatch(value: number, matches: number) {
  return matches > 0 ? (value / matches).toFixed(1) : '0.0';
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
