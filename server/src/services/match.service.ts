import { BadRequestError, NotFoundError } from '../lib/errors.js';
import * as matchRepository from '../repositories/match.repository.js';
import type { MatchDetail, MatchListItem } from '../repositories/match.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import * as seasonRepository from '../repositories/season.repository.js';
import * as voteRepository from '../repositories/match-vote.repository.js';
import type {
  AutoBalanceTeamsInput,
  CreateMatchInput,
  MatchPlayerInput,
  SetMatchPresenceInput,
  SetMatchTeamsInput,
  TransitionMatchInput,
  UpdateMatchInput,
} from '../schemas/match.schema.js';
import type { Team } from '../schemas/enums.js';
import { resolveSeason, toSeasonDto } from './season.service.js';
import { balanceTeams } from './team-balancer.js';
import { consolidateMatchVotes } from './vote.service.js';

type MatchListQuery = {
  seasonId?: string;
};

type Viewer = {
  isAdmin: boolean;
  playerId: string | null;
};

function toMatchListItem(match: MatchListItem) {
  return {
    id: match.id,
    seasonId: match.seasonId,
    date: match.date,
    location: match.location,
    status: match.status,
    whiteScore: match.whiteScore,
    blackScore: match.blackScore,
    chronicle: match.chronicle,
    mvpPlayer: match.mvpPlayer,
    antiMvpPlayer: match.antiMvpPlayer,
    presenceCount: match.presence.length,
  };
}

function toMatchDetail(match: MatchDetail) {
  const teamLineup = (team: Team) =>
    match.players
      .filter((entry) => entry.team === team)
      .map((entry) => ({
        id: entry.id,
        player: entry.player,
        isGoalkeeper: entry.isGoalkeeper,
        goals: entry.goals,
        assists: entry.assists,
        goalsConcededAsGk: entry.goalsConcededAsGk,
      }));

  return {
    id: match.id,
    seasonId: match.seasonId,
    date: match.date,
    location: match.location,
    status: match.status,
    whiteScore: match.whiteScore,
    blackScore: match.blackScore,
    chronicle: match.chronicle,
    mvpPlayer: match.mvpPlayer,
    antiMvpPlayer: match.antiMvpPlayer,
    teams: {
      PRIMARY: {
        team: 'PRIMARY' as const,
        score: match.whiteScore,
        players: teamLineup('PRIMARY'),
      },
      SECONDARY: {
        team: 'SECONDARY' as const,
        score: match.blackScore,
        players: teamLineup('SECONDARY'),
      },
    },
    // Votos individuais NÃO são expostos (voto secreto): só o consolidado (MVP/Anti-MVP).
    presence: match.presence.map((entry) => entry.player),
  };
}

async function getExistingMatch(id: string) {
  const match = await matchRepository.findById(id);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }
  return match;
}

async function getMatchSeason(match: { seasonId: string }) {
  const season = await seasonRepository.findById(match.seasonId);
  if (!season) {
    throw new NotFoundError('Temporada da partida não encontrada');
  }
  return season;
}

async function assertLineup(lineup: MatchPlayerInput[], groupId: string) {
  const ids = lineup.map((entry) => entry.playerId);

  if (new Set(ids).size !== ids.length) {
    throw new BadRequestError('Jogador repetido na escalação');
  }

  if (ids.length === 0) {
    return;
  }

  const players = await playerRepository.findByIds(ids);
  const foundIds = new Set(players.map((player) => player.id));
  const missing = ids.filter((id) => !foundIds.has(id));

  if (missing.length > 0) {
    throw new BadRequestError(`Jogadores não encontrados: ${missing.join(', ')}`);
  }

  if (players.some((player) => player.groupId !== groupId)) {
    throw new BadRequestError('Escalação contém jogador de outro grupo');
  }
}

async function assertPlayerBelongsToGroup(playerId: string, groupId: string, label: string) {
  const [player] = await playerRepository.findByIds([playerId]);

  if (!player) {
    throw new BadRequestError(`${label} não encontrado`);
  }

  if (player.groupId !== groupId) {
    throw new BadRequestError(`${label} pertence a outro grupo`);
  }
}

async function assertMatchPeople(
  input: { mvpPlayerId?: string | null; antiMvpPlayerId?: string | null },
  groupId: string,
) {
  if (input.mvpPlayerId) {
    await assertPlayerBelongsToGroup(input.mvpPlayerId, groupId, 'MVP');
  }

  if (input.antiMvpPlayerId) {
    await assertPlayerBelongsToGroup(input.antiMvpPlayerId, groupId, 'Anti-MVP');
  }

  if (input.mvpPlayerId && input.mvpPlayerId === input.antiMvpPlayerId) {
    throw new BadRequestError('MVP e Anti-MVP não podem ser o mesmo jogador');
  }
}

function toWriteLineup(players: MatchPlayerInput[]) {
  return players.map((entry) => ({
    playerId: entry.playerId,
    team: entry.team,
    isGoalkeeper: entry.isGoalkeeper,
    goals: entry.goals,
    assists: entry.assists,
    goalsConcededAsGk: entry.goalsConcededAsGk,
  }));
}

async function loadMatchDetail(id: string) {
  const match = await getExistingMatch(id);
  return toMatchDetail(match);
}

// Edição de times só antes da partida terminar (DRAFT/OPEN).
function assertTeamsEditable(match: { status: string }) {
  if (match.status !== 'DRAFT' && match.status !== 'OPEN') {
    throw new BadRequestError('Times só podem ser alterados antes do fim da partida');
  }
}

export async function listMatches(query: MatchListQuery, viewer: Viewer) {
  const season = await resolveSeason(query.seasonId);
  const matches = await matchRepository.findManyBySeason(season.id);

  // Rascunho é visível apenas para Admins.
  const visible = viewer.isAdmin ? matches : matches.filter((match) => match.status !== 'DRAFT');

  return {
    season: toSeasonDto(season),
    matches: visible.map(toMatchListItem),
  };
}

export async function getMatch(id: string, viewer: Viewer) {
  const match = await getExistingMatch(id);

  if (match.status === 'DRAFT' && !viewer.isAdmin) {
    throw new NotFoundError('Partida não encontrada');
  }

  return toMatchDetail(match);
}

export async function createMatch(input: CreateMatchInput) {
  const season = await resolveSeason(input.seasonId);

  // Escalação exige confirmação de presença — e presença só existe com a partida criada.
  if (input.players.length > 0) {
    throw new BadRequestError(
      'Escalação só com jogadores confirmados: crie a partida, abra e confirme presença antes de escalar',
    );
  }

  await assertMatchPeople(input, season.groupId);

  const match = await matchRepository.create({
    seasonId: season.id,
    date: input.date,
    location: input.location,
    status: input.status,
    whiteScore: input.whiteScore ?? null,
    blackScore: input.blackScore ?? null,
    chronicle: input.chronicle ?? null,
    mvpPlayerId: input.mvpPlayerId ?? null,
    antiMvpPlayerId: input.antiMvpPlayerId ?? null,
    players: {
      create: toWriteLineup(input.players),
    },
  });

  return toMatchDetail(match);
}

export async function updateMatch(id: string, input: UpdateMatchInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  await assertMatchPeople(input, season.groupId);

  // Placar é edição manual livre do Admin: sem validação contra gols lançados.
  const match = await matchRepository.update(id, {
    date: input.date,
    location: input.location,
    whiteScore: input.whiteScore,
    blackScore: input.blackScore,
    chronicle: input.chronicle,
    mvpPlayerId: input.mvpPlayerId,
    antiMvpPlayerId: input.antiMvpPlayerId,
  });

  return toMatchDetail(match);
}

export async function transitionMatch(id: string, input: TransitionMatchInput) {
  const existing = await getExistingMatch(id);

  // Troca sempre manual do Admin, sem regras automáticas de tempo/quórum.
  if (existing.status === input.status) {
    return loadMatchDetail(id);
  }

  // Fechar a janela consolida os votos (empate exige escolha manual no input).
  if (input.status === 'CLOSED') {
    await consolidateMatchVotes(id, {
      mvpPlayerId: input.mvpPlayerId,
      antiMvpPlayerId: input.antiMvpPlayerId,
    });
  }

  const match = await matchRepository.update(id, { status: input.status });
  return toMatchDetail(match);
}

// Partidas FINISHED onde o espectador participou (confirmado + escalado) e ainda não enviou stats.
export async function listPendingSubmissions(viewer: Viewer) {
  if (!viewer.playerId) {
    return { matches: [] };
  }

  const season = await resolveSeason();
  const [matches, votedIds, lineupIds] = await Promise.all([
    matchRepository.findManyBySeason(season.id),
    voteRepository.findVotedMatchIds(viewer.playerId),
    matchRepository.findLineupMatchIdsByPlayer(viewer.playerId),
  ]);

  const voted = new Set(votedIds);
  const lined = new Set(lineupIds);

  const pending = matches.filter(
    (match) =>
      match.status === 'FINISHED' &&
      !voted.has(match.id) &&
      lined.has(match.id) &&
      match.presence.some((entry) => entry.playerId === viewer.playerId),
  );

  return { matches: pending.map(toMatchListItem) };
}

export async function setPresence(id: string, input: SetMatchPresenceInput) {
  const existing = await getExistingMatch(id);

  if (existing.status !== 'DRAFT' && existing.status !== 'OPEN') {
    throw new BadRequestError('Presença só pode ser alterada antes do fim da partida');
  }

  const season = await getMatchSeason(existing);
  await assertPlayerBelongsToGroup(input.playerId, season.groupId, 'Jogador');

  if (input.present) {
    await matchRepository.addPresence(id, input.playerId);
  } else {
    await matchRepository.removePresence(id, input.playerId);
  }

  return loadMatchDetail(id);
}

export async function setTeams(id: string, input: SetMatchTeamsInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  assertTeamsEditable(existing);
  await assertLineup(input.players, season.groupId);

  // Regra: escalar também confirma presença — quem entra em campo fica confirmado.
  const confirmed = new Set(existing.presence.map((entry) => entry.playerId));
  const toConfirm = input.players
    .map((entry) => entry.playerId)
    .filter((playerId) => !confirmed.has(playerId));

  await matchRepository.replacePlayers(id, toWriteLineup(input.players));
  await matchRepository.addPresenceMany(id, toConfirm);

  return loadMatchDetail(id);
}

export async function autoBalanceTeams(id: string, input: AutoBalanceTeamsInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  assertTeamsEditable(existing);

  // Sorteio usa só quem confirmou presença — nunca o elenco inteiro cadastrado.
  const presentIds = new Set(existing.presence.map((entry) => entry.playerId));
  if (presentIds.size < 2) {
    throw new BadRequestError('Sorteio exige pelo menos 2 jogadores com presença confirmada');
  }

  const roster = await playerRepository.findManyByGroup(season.groupId);
  const requestedIds = input.playerIds;
  const selected = roster.filter(
    (player) => presentIds.has(player.id) && (!requestedIds || requestedIds.includes(player.id)),
  );

  if (selected.length < 2) {
    throw new BadRequestError('São necessários pelo menos 2 jogadores confirmados para montar os times');
  }

  const assignments = balanceTeams(selected, input.teamSize);
  const lineup: MatchPlayerInput[] = assignments.map((assignment) => ({
    playerId: assignment.playerId,
    team: assignment.team,
    isGoalkeeper: selected.find((player) => player.id === assignment.playerId)?.position === 'GOL',
    goals: 0,
    assists: 0,
    goalsConcededAsGk: 0,
  }));

  await matchRepository.replacePlayers(id, toWriteLineup(lineup));

  return loadMatchDetail(id);
}

export async function deleteMatch(id: string) {
  await getExistingMatch(id);
  await matchRepository.remove(id);
}
