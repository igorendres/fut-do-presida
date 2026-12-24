import { ArrowLeftRight, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { readableTeamColor } from '@/lib/team-color';
import type { PlayerPosition, PlayerSummary, Team } from '@/types/api';

export type BoardEntry = {
  playerId: string;
  name: string;
  position: PlayerPosition;
  team: Team;
};

type TeamBoardProps = {
  teamName: string;
  teamColor: string;
  entries: BoardEntry[];
  available: PlayerSummary[];
  onAdd: (playerId: string) => void;
  onMove: (playerId: string) => void;
  onRemove: (playerId: string) => void;
};

// Coluna de um time na edição: adiciona, move e remove escalação.
export function TeamBoard({ teamName, teamColor, entries, available, onAdd, onMove, onRemove }: TeamBoardProps) {
  const [selected, setSelected] = useState('');
  const { theme } = useTheme();
  const teamInk = readableTeamColor(teamColor, theme);

  function handleAdd() {
    if (!selected) {
      return;
    }
    onAdd(selected);
    setSelected('');
  }

  return (
    <div className="min-w-0 rounded-xl border border-border bg-card/60 p-2">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="min-w-0 truncate text-[11px] font-bold uppercase tracking-wide" style={{ color: teamInk }}>
          {teamName}
        </span>
        <span className="shrink-0 text-[9px] uppercase text-muted-foreground">{entries.length} jogadores</span>
      </div>

      {entries.length === 0 ? (
        <p className="py-3 text-center text-[11px] text-muted-foreground">Sem jogadores</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((entry) => (
            <li key={entry.playerId} className="flex min-h-11 items-center gap-1">
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium" title={entry.name}>
                {entry.name}
                <span className="ml-1 text-[9px] uppercase text-muted-foreground">{entry.position}</span>
              </span>
              <button
                type="button"
                onClick={() => onMove(entry.playerId)}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                title="Trocar de time"
                aria-label={`Trocar ${entry.name} de time`}
              >
                <ArrowLeftRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(entry.playerId)}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                title="Remover da escalação"
                aria-label={`Remover ${entry.name} da escalação`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 ? (
        <div className="mt-1.5 flex items-center gap-1 border-t border-border/60 pt-1.5">
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger className="h-11 min-w-0 flex-1 text-sm">
              <SelectValue placeholder="Adicionar jogador" />
            </SelectTrigger>
            <SelectContent>
              {available.map((player) => (
                <SelectItem key={player.id} value={player.id}>
                  {player.name} · {player.position}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            variant="secondary"
            className="h-11 w-11 shrink-0 p-0"
            onClick={handleAdd}
            disabled={!selected}
            title={`Adicionar ao ${teamName}`}
            aria-label={`Adicionar jogador ao ${teamName}`}
          >
            <Plus className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
