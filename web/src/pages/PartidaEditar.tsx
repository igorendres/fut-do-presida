import { ArrowLeft, Check, Dices, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorState } from '@/components/shared/DataState';
import { PageHeader } from '@/components/shared/PageHeader';
import { CloseMatchDialog } from '@/components/matches/CloseMatchDialog';
import { TeamBoard, type BoardEntry } from '@/components/matches/TeamBoard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import {
  autoBalanceTeams,
  deleteMatch,
  getActiveGroup,
  getMatch,
  setMatchTeams,
  updateMatch,
  updateMatchStatus,
} from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { isoToInputDate, isoToInputTime, todayInputValue } from '@/lib/format';
import type { MatchDetail, MatchStatus } from '@/types/api';

type BusyState = 'status' | 'info' | 'teams' | 'balance' | 'score' | null;

// Seletor visual dos 4 estados da partida — troca sempre manual do Admin.
const STATUS_OPTIONS: Array<{ status: MatchStatus; label: string; hint: string }> = [
  { status: 'DRAFT', label: 'Rascunho', hint: 'Só admins veem' },
  { status: 'OPEN', label: 'Aberta', hint: 'Presença + times' },
  { status: 'FINISHED', label: 'Terminada', hint: 'Votos abertos' },
  { status: 'CLOSED', label: 'Encerrada', hint: 'Dados consolidados' },
];

function boardLineup(match: MatchDetail): BoardEntry[] {
  return (['PRIMARY', 'SECONDARY'] as const).flatMap((team) =>
    match.teams[team].players.map((entry) => ({
      playerId: entry.player.id,
      name: entry.player.name,
      position: entry.player.position,
      team,
    })),
  );
}

export function PartidaEditarPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { player: authPlayer, meLoading } = useAuth();
  const matchQuery = useAsyncData(() => getMatch(id), [id]);
  const groupQuery = useAsyncData(() => getActiveGroup(), []);

  const [date, setDate] = useState(todayInputValue());
  const [time, setTime] = useState('20:00');
  const [location, setLocation] = useState('');
  const [lineup, setLineup] = useState<BoardEntry[]>([]);
  const [whiteScore, setWhiteScore] = useState('0');
  const [blackScore, setBlackScore] = useState('0');
  const [teamSize, setTeamSize] = useState('8');
  const [busy, setBusy] = useState<BusyState>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadedId = matchQuery.data?.id;

  // Sincroniza o formulário só ao carregar a partida (edições externas não apagam rascunho digitado).
  useEffect(() => {
    const data = matchQuery.data;
    if (!data) {
      return;
    }
    setDate(isoToInputDate(data.date));
    setTime(isoToInputTime(data.date));
    setLocation(data.location);
    setWhiteScore(String(data.whiteScore ?? 0));
    setBlackScore(String(data.blackScore ?? 0));
    setLineup(boardLineup(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedId]);

  function applyLocal(updated: MatchDetail) {
    setLineup(boardLineup(updated));
    setWhiteScore(String(updated.whiteScore ?? 0));
    setBlackScore(String(updated.blackScore ?? 0));
    setLocation(updated.location);
    setDate(isoToInputDate(updated.date));
    setTime(isoToInputTime(updated.date));
  }

  function reportFailure(fallback: string) {
    return (actionError: unknown) => {
      setError(actionError instanceof Error ? actionError.message : fallback);
    };
  }

  async function runAction(kind: BusyState, action: () => Promise<MatchDetail>, okMessage: string) {
    setBusy(kind);
    setError(null);
    setSuccess(null);
    try {
      const updated = await action();
      applyLocal(updated);
      setSuccess(okMessage);
      notifyDataChanged();
    } catch (actionError) {
      reportFailure('Falha ao salvar')(actionError);
    } finally {
      setBusy(null);
    }
  }

  const changeStatus = (target: MatchStatus) =>
    runAction('status', () => updateMatchStatus(id, target), `Status: ${target}`);

  // Fechar passa pelo modal: mostra consolidação e obrige escolha em empate.
  function handleStatusClick(target: MatchStatus) {
    if (target === 'CLOSED' && matchQuery.data?.status === 'FINISHED') {
      setCloseOpen(true);
      return;
    }
    changeStatus(target);
  }

  // Apagar: confirmação em modal, cascata no server remove escalação/presença/votos.
  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteMatch(id);
      notifyDataChanged();
      navigate('/partidas');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Não foi possível apagar a partida');
      setDeleteOpen(false);
      setDeleting(false);
    }
  }

  const saveInfo = () =>
    runAction(
      'info',
      () => updateMatch(id, { date: `${date}T${time}:00-03:00`, location }),
      'Dados da partida salvos.',
    );

  const saveTeams = () =>
    runAction(
      'teams',
      () =>
        setMatchTeams(
          id,
          lineup.map((entry) => ({
            playerId: entry.playerId,
            team: entry.team,
            isGoalkeeper: entry.position === 'GOL',
            goals: 0,
            assists: 0,
          })),
        ),
      'Escalação salva.',
    );

  const balanceTeams = () =>
    runAction('balance', () => autoBalanceTeams(id, Number(teamSize)), 'Times sorteados entre os confirmados.');

  const saveScore = () =>
    runAction(
      'score',
      () => updateMatch(id, { whiteScore: Number(whiteScore), blackScore: Number(blackScore) }),
      'Placar salvo.',
    );

  if (meLoading && !authPlayer) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!authPlayer || authPlayer.role !== 'ADMIN') {
    return (
      <ErrorState message="Acesso restrito a administradores." onRetry={() => window.history.back()} />
    );
  }

  if (matchQuery.loading && !matchQuery.data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (matchQuery.error) {
    return <ErrorState message={matchQuery.error} onRetry={matchQuery.reload} />;
  }

  const match = matchQuery.data;
  if (!match) {
    return null;
  }

  const group = groupQuery.data;
  const primaryName = group?.primaryTeamName ?? 'Branco';
  const primaryColor = group?.primaryTeamColor ?? '#FFFFFF';
  const secondaryName = group?.secondaryTeamName ?? 'Preto';
  const secondaryColor = group?.secondaryTeamColor ?? '#DAA520';
  const players = group?.players ?? [];
  const lineupIds = new Set(lineup.map((entry) => entry.playerId));
  // Escalar também confirma presença — quem entra no quadro já sai confirmado.
  const available = players.filter((player) => !lineupIds.has(player.id));
  const primaryLineup = lineup.filter((entry) => entry.team === 'PRIMARY');
  const secondaryLineup = lineup.filter((entry) => entry.team === 'SECONDARY');
  const teamsEditable = match.status === 'DRAFT' || match.status === 'OPEN';
  const canDraw = match.status === 'OPEN' && match.presence.length >= 2;

  function movePlayer(playerId: string) {
    setLineup((current) =>
      current.map((entry) =>
        entry.playerId === playerId
          ? { ...entry, team: entry.team === 'PRIMARY' ? 'SECONDARY' : 'PRIMARY' }
          : entry,
      ),
    );
  }

  function removePlayer(playerId: string) {
    setLineup((current) => current.filter((entry) => entry.playerId !== playerId));
  }

  function addPlayer(team: 'PRIMARY' | 'SECONDARY', playerId: string) {
    const player = players.find((entry) => entry.id === playerId);
    if (!player || lineupIds.has(playerId)) {
      return;
    }
    setLineup((current) => [
      ...current,
      { playerId: player.id, name: player.name, position: player.position, team },
    ]);
  }

  return (
    <div>
      <PageHeader
        title="Editar partida"
        description={`${isoToInputDate(match.date)} · ${match.location}`}
        action={
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link to="/partidas">
              <ArrowLeft className="size-3.5" />
              Voltar
            </Link>
          </Button>
        }
      />

      <div className="space-y-4">
        {/* Máquina de estados: 4 botões, troca manual do Admin. */}
        <section className="rounded-xl border border-border bg-card/60 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Status da partida
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {STATUS_OPTIONS.map((option) => {
              const active = match.status === option.status;
              return (
                <button
                  key={option.status}
                  type="button"
                  onClick={() => handleStatusClick(option.status)}
                  disabled={busy !== null}
                  className={`flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-center transition-colors ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-secondary/30 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wide">{option.label}</span>
                  <span className="text-[8px] leading-tight">{option.hint}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Dados gerais */}
        <section className="rounded-xl border border-border bg-card/60 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Dados</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-date">Data</Label>
              <Input id="edit-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-time">Horário</Label>
              <Input id="edit-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            </div>
          </div>
          <div className="mt-2 space-y-1.5">
            <Label htmlFor="edit-location">Local</Label>
            <Input
              id="edit-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Arena Fut do Presida"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full gap-1.5"
            onClick={saveInfo}
            disabled={busy !== null || location.trim().length < 2}
          >
            <Save className="size-3.5" />
            {busy === 'info' ? 'Salvando...' : 'Salvar dados'}
          </Button>
        </section>

        {/* Presença (leitura: confirmação é do jogador no card da partida) */}
        <section className="rounded-xl border border-border bg-card/60 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Presença confirmada ({match.presence.length})
          </p>
          {match.presence.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">Ninguém confirmou ainda.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {match.presence.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-full border border-border/70 bg-secondary/60 px-2 py-0.5 text-[10px] font-medium"
                >
                  {entry.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Times */}
        {teamsEditable ? (
          <section className="rounded-xl border border-border bg-card/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Times ({primaryLineup.length} x {secondaryLineup.length})
              </p>
              <div className="flex items-center gap-2">
                <Select value={teamSize} onValueChange={setTeamSize}>
                  <SelectTrigger className="h-8 w-[104px] text-xs">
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
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={balanceTeams}
                  disabled={busy !== null || !canDraw}
                  title={
                    match.status === 'OPEN'
                      ? 'Sorteia só entre os confirmados'
                      : 'Abra a partida para sortear entre os confirmados'
                  }
                >
                  <Dices className="size-4" />
                  Sortear
                </Button>
              </div>
            </div>

            {match.status === 'OPEN' && match.presence.length < 2 ? (
              <p className="mb-2 text-[10px] text-amber-400">
                Sorteio exige pelo menos 2 confirmações de presença.
              </p>
            ) : null}

            {match.presence.length === 0 && lineup.length === 0 ? (
              <p className="mb-2 text-[10px] text-amber-400">
                Nenhum confirmado: ao escalar, o jogador já sai confirmado.
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <TeamBoard
                teamName={primaryName}
                teamColor={primaryColor}
                entries={primaryLineup}
                available={available}
                onAdd={(playerId) => addPlayer('PRIMARY', playerId)}
                onMove={movePlayer}
                onRemove={removePlayer}
              />
              <TeamBoard
                teamName={secondaryName}
                teamColor={secondaryColor}
                entries={secondaryLineup}
                available={available}
                onAdd={(playerId) => addPlayer('SECONDARY', playerId)}
                onMove={movePlayer}
                onRemove={removePlayer}
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="mt-2 w-full gap-1.5"
              onClick={saveTeams}
              disabled={busy !== null || lineup.length < 2}
            >
              <Save className="size-3.5" />
              {busy === 'teams' ? 'Salvando...' : 'Salvar escalação'}
            </Button>
          </section>
        ) : null}

        {/* Placar manual, livre dos gols lançados */}
        <section className="rounded-xl border border-border bg-card/60 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Placar (edição manual)
          </p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-white" style={{ color: primaryColor }}>
                {primaryName}
              </Label>
              <Input
                id="edit-white"
                type="number"
                min={0}
                value={whiteScore}
                onChange={(event) => setWhiteScore(event.target.value)}
                className="text-center text-lg font-bold"
              />
            </div>
            <span className="pb-3 text-xs font-bold text-muted-foreground">x</span>
            <div className="space-y-1.5">
              <Label htmlFor="edit-black" style={{ color: secondaryColor }}>
                {secondaryName}
              </Label>
              <Input
                id="edit-black"
                type="number"
                min={0}
                value={blackScore}
                onChange={(event) => setBlackScore(event.target.value)}
                className="text-center text-lg font-bold"
              />
            </div>
          </div>
          <Button className="mt-2 w-full gap-1.5" onClick={saveScore} disabled={busy !== null}>
            <Save className="size-3.5" />
            {busy === 'score' ? 'Salvando...' : 'Salvar placar'}
          </Button>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            Placar não precisa bater com gols/assistências lançados.
          </p>
        </section>

        {/* Zona de risco: apagar partida (Admin) */}
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-3">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-destructive">
            Zona de risco
          </p>
          <p className="mb-2 text-[10px] text-muted-foreground">
            Apaga a partida e, em cascata, escalação, presença e votos. Não há desfazer.
          </p>
          <Button
            variant="destructive"
            size="sm"
            className="w-full gap-1.5"
            onClick={() => setDeleteOpen(true)}
            disabled={busy !== null || deleting}
          >
            <Trash2 className="size-3.5" />
            Apagar partida
          </Button>
        </section>

        <div className="flex items-center justify-center gap-2">
          <Badge variant="muted" className="text-[9px] uppercase">
            {match.status}
          </Badge>
          <span className="text-[10px] text-muted-foreground">
            MVP/Anti-MVP saem do voto secreto dos confirmados.
          </span>
        </div>

        {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
        {success ? (
          <p className="flex items-center gap-1 text-sm font-medium text-emerald-400">
            <Check className="size-4" /> {success}
          </p>
        ) : null}
      </div>

      <CloseMatchDialog
        matchId={id}
        open={closeOpen}
        onOpenChange={setCloseOpen}
        onClosed={() => setSuccess('Partida encerrada e votos consolidados.')}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar partida?</DialogTitle>
            <DialogDescription>
              {isoToInputDate(matchQuery.data?.date ?? new Date().toISOString())} ·{' '}
              {matchQuery.data?.location} — escalação, presença e votos serão removidos em cascata.
              Essa ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Apagando...' : 'Apagar definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
