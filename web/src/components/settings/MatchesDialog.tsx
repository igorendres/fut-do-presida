import { ArrowLeftRight, Check, Crown, Dices, Plus, Save, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAsyncData } from '@/hooks/use-async-data';
import { autoBalanceTeams, createMatch, finishMatch, getActiveGroup, setMatchTeams } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { formatMatchDate, todayInputValue } from '@/lib/format';
import type { MatchDetail, PlayerPosition, Team } from '@/types/api';

type LineupEntry = {
  playerId: string;
  name: string;
  position: PlayerPosition;
  team: Team;
  goals: number;
  assists: number;
};

type MatchesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type BusyState = 'create' | 'balance' | 'teams' | 'finish' | null;

function lineupFromMatch(match: MatchDetail): LineupEntry[] {
  return (['PRIMARY', 'SECONDARY'] as const).flatMap((team) =>
    match.teams[team].players.map((entry) => ({
      playerId: entry.player.id,
      name: entry.player.name,
      position: entry.player.position,
      team,
      goals: entry.goals,
      assists: entry.assists,
    })),
  );
}

export function MatchesDialog({ open, onOpenChange }: MatchesDialogProps) {
  const group = useAsyncData(() => getActiveGroup(), [], { enabled: open });
  const [date, setDate] = useState(todayInputValue());
  const [time, setTime] = useState('20:00');
  const [location, setLocation] = useState('Arena Fut do Presida');
  const [teamSize, setTeamSize] = useState('8');
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [lineup, setLineup] = useState<LineupEntry[]>([]);
  const [whiteScore, setWhiteScore] = useState('0');
  const [blackScore, setBlackScore] = useState('0');
  const [mvpId, setMvpId] = useState('none');
  const [busy, setBusy] = useState<BusyState>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function applyMatch(updated: MatchDetail) {
    setMatch(updated);
    setLineup(lineupFromMatch(updated));
  }

  async function handleCreate() {
    setBusy('create');
    setError(null);
    setSuccess(null);

    try {
      const created = await createMatch({ date: `${date}T${time}:00-03:00`, location });
      applyMatch(created);
      notifyDataChanged();

      try {
        const balanced = await autoBalanceTeams(created.id, Number(teamSize));
        applyMatch(balanced);
        setSuccess('Partida criada e times sorteados.');
      } catch {
        setSuccess('Partida criada. Não foi possível sortear os times automaticamente.');
      }
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Não foi possível criar a partida');
    } finally {
      setBusy(null);
    }
  }

  async function handleBalance() {
    if (!match) {
      return;
    }

    setBusy('balance');
    setError(null);

    try {
      const balanced = await autoBalanceTeams(match.id, Number(teamSize));
      applyMatch(balanced);
      setSuccess('Times sorteados novamente.');
      notifyDataChanged();
    } catch (balanceError) {
      setError(balanceError instanceof Error ? balanceError.message : 'Não foi possível sortear os times');
    } finally {
      setBusy(null);
    }
  }

  async function handleSaveTeams() {
    if (!match) {
      return;
    }

    setBusy('teams');
    setError(null);

    try {
      const updated = await setMatchTeams(
        match.id,
        lineup.map((entry) => ({
          playerId: entry.playerId,
          team: entry.team,
          goals: entry.goals,
          assists: entry.assists,
        })),
      );
      applyMatch(updated);
      setSuccess('Escalação salva.');
      notifyDataChanged();
    } catch (teamsError) {
      setError(teamsError instanceof Error ? teamsError.message : 'Não foi possível salvar a escalação');
    } finally {
      setBusy(null);
    }
  }

  async function handleFinish() {
    if (!match) {
      return;
    }

    setBusy('finish');
    setError(null);

    try {
      const finished = await finishMatch(match.id, {
        whiteScore: Number(whiteScore),
        blackScore: Number(blackScore),
        mvpPlayerId: mvpId === 'none' ? null : mvpId,
        players: lineup.map((entry) => ({
          playerId: entry.playerId,
          team: entry.team,
          goals: entry.goals,
          assists: entry.assists,
        })),
      });
      applyMatch(finished);
      setSuccess('Partida encerrada com sucesso.');
      notifyDataChanged();
    } catch (finishError) {
      setError(finishError instanceof Error ? finishError.message : 'Não foi possível encerrar a partida');
    } finally {
      setBusy(null);
    }
  }

  function resetFlow() {
    setMatch(null);
    setLineup([]);
    setWhiteScore('0');
    setBlackScore('0');
    setMvpId('none');
    setSuccess(null);
    setError(null);
  }

  function movePlayer(playerId: string) {
    setLineup((current) =>
      current.map((entry) =>
        entry.playerId === playerId
          ? { ...entry, team: entry.team === 'PRIMARY' ? 'SECONDARY' : 'PRIMARY' }
          : entry,
      ),
    );
  }

  function updateStat(playerId: string, field: 'goals' | 'assists', value: string) {
    const parsed = Number.parseInt(value, 10);
    setLineup((current) =>
      current.map((entry) =>
        entry.playerId === playerId ? { ...entry, [field]: Number.isNaN(parsed) ? 0 : parsed } : entry,
      ),
    );
  }

  const isFinished = match?.status === 'FINISHED';
  const whiteLineup = lineup.filter((entry) => entry.team === 'PRIMARY');
  const blackLineup = lineup.filter((entry) => entry.team === 'SECONDARY');
  const primaryName = group.data?.primaryTeamName ?? 'Branco';
  const primaryColor = group.data?.primaryTeamColor ?? '#FFFFFF';
  const secondaryName = group.data?.secondaryTeamName ?? 'Preto';
  const secondaryColor = group.data?.secondaryTeamColor ?? '#DAA520';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Partidas</DialogTitle>
          <DialogDescription>
            Crie a nova pelada, sorteie os times e registre placar, gols e MVP.
          </DialogDescription>
        </DialogHeader>

        {!match ? (
          <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Nova partida</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="match-date">Data</Label>
                <Input id="match-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="match-time">Horário</Label>
                <Input id="match-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="match-location">Local</Label>
              <Input
                id="match-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Arena Fut do Presida"
              />
            </div>
            <Button
              className="w-full gap-2"
              onClick={handleCreate}
              disabled={busy !== null || location.trim().length < 2}
            >
              <Plus className="size-4" />
              {busy === 'create' ? 'Criando...' : 'Criar partida e sortear times'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/20 px-3 py-2">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Partida</p>
                <p className="text-xs font-semibold">
                  {formatMatchDate(match.date)} · {match.location}
                </p>
              </div>
              <Badge variant={isFinished ? 'muted' : 'gold'} className="text-[9px] uppercase">
                {isFinished ? 'Encerrada' : 'Agendada'}
              </Badge>
            </div>

            {!isFinished ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    Times ({whiteLineup.length} x {blackLineup.length})
                  </p>
                  <div className="flex items-center gap-2">
                    <Select value={teamSize} onValueChange={setTeamSize}>
                      <SelectTrigger className="h-8 w-[112px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[5, 6, 7, 8, 9].map((size) => (
                          <SelectItem key={size} value={String(size)}>
                            {size} por time
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" onClick={handleBalance} disabled={busy !== null} className="gap-1.5">
                      <Dices className="size-4" />
                      Sortear
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <TeamEditor
                    teamName={primaryName}
                    teamColor={primaryColor}
                    entries={whiteLineup}
                    onMove={movePlayer}
                    onStat={updateStat}
                  />
                  <TeamEditor
                    teamName={secondaryName}
                    teamColor={secondaryColor}
                    entries={blackLineup}
                    onMove={movePlayer}
                    onStat={updateStat}
                  />
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={handleSaveTeams}
                  disabled={busy !== null || lineup.length === 0}
                >
                  <Save className="size-4" />
                  {busy === 'teams' ? 'Salvando...' : 'Salvar escalação'}
                </Button>

                <div className="space-y-2 rounded-xl border border-border bg-secondary/20 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    Registrar resultado
                  </p>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="white-score" style={{ color: primaryColor }}>
                        {primaryName}
                      </Label>
                      <Input
                        id="white-score"
                        type="number"
                        min={0}
                        value={whiteScore}
                        onChange={(event) => setWhiteScore(event.target.value)}
                        className="text-center text-lg font-bold"
                      />
                    </div>
                    <span className="pb-3 text-xs font-bold text-muted-foreground">x</span>
                    <div className="space-y-1.5">
                      <Label htmlFor="black-score" style={{ color: secondaryColor }}>
                        {secondaryName}
                      </Label>
                      <Input
                        id="black-score"
                        type="number"
                        min={0}
                        value={blackScore}
                        onChange={(event) => setBlackScore(event.target.value)}
                        className="text-center text-lg font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>MVP</Label>
                    <Select value={mvpId} onValueChange={setMvpId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o MVP" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem MVP</SelectItem>
                        {lineup.map((entry) => (
                          <SelectItem key={entry.playerId} value={entry.playerId}>
                            {entry.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button className="w-full gap-1.5" onClick={handleFinish} disabled={busy !== null}>
                    <Trophy className="size-4" />
                    {busy === 'finish' ? 'Encerrando...' : 'Encerrar partida'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
                <p className="text-3xl font-black tabular-nums">
                  {match.whiteScore ?? 0}
                  <span className="mx-1 text-lg text-muted-foreground">-</span>
                  {match.blackScore ?? 0}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1 text-xs font-semibold">
                  <Crown className="size-3.5 text-primary" /> MVP: {match.mvpPlayer?.name ?? 'não definido'}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={resetFlow}>
                  Nova partida
                </Button>
              </div>
            )}
          </div>
        )}

        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
        {success ? (
          <p className="flex items-center gap-1 text-xs font-medium text-emerald-400">
            <Check className="size-3.5" /> {success}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TeamEditor({
  teamName,
  teamColor,
  entries,
  onMove,
  onStat,
}: {
  teamName: string;
  teamColor: string;
  entries: LineupEntry[];
  onMove: (playerId: string) => void;
  onStat: (playerId: string, field: 'goals' | 'assists', value: string) => void;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card/60 p-2">
      <div className="mb-1.5 flex items-center justify-between">
        <span
          className="text-[10px] font-bold uppercase tracking-wide"
          style={{ color: teamColor }}
        >
          {teamName}
        </span>
        <span className="text-[9px] uppercase text-muted-foreground">G / A</span>
      </div>
      {entries.length === 0 ? (
        <p className="py-4 text-center text-[10px] text-muted-foreground">Sem jogadores</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((entry) => (
            <li key={entry.playerId} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMove(entry.playerId)}
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                title="Trocar de time"
              >
                <ArrowLeftRight className="size-3" />
              </button>
              <span className="min-w-0 flex-1 truncate text-[10px] font-medium" title={entry.name}>
                {entry.name}
              </span>
              <input
                type="number"
                min={0}
                value={entry.goals}
                onChange={(event) => onStat(entry.playerId, 'goals', event.target.value)}
                className="h-5 w-7 rounded border border-border bg-secondary px-0.5 text-center text-[10px] tabular-nums focus:outline-none focus:ring-1 focus:ring-ring"
                aria-label={`Gols de ${entry.name}`}
              />
              <input
                type="number"
                min={0}
                value={entry.assists}
                onChange={(event) => onStat(entry.playerId, 'assists', event.target.value)}
                className="h-5 w-7 rounded border border-border bg-secondary px-0.5 text-center text-[10px] tabular-nums focus:outline-none focus:ring-1 focus:ring-ring"
                aria-label={`Assistências de ${entry.name}`}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
