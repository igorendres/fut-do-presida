import { BadRequestError, NotFoundError } from '../lib/errors.js';
import * as matchRepository from '../repositories/match.repository.js';
import type { MatchDetail, MatchListItem } from '../repositories/match.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import * as seasonRepository from '../repositories/season.repository.js';
import type {
  AutoBalanceTeamsInput,
  CreateMatchInput,
  FinishMatchInput,
  MatchPlayerInput,
  SetMatchTeamsInput,
  UpdateMatchInput,
} from '../schemas/match.schema.js';
import type { Team } from '../schemas/enums.js';
import { resolveSeason, toSeasonDto } from './season.service.js';
import { balanceTeams } from './team-balancer.js';
import { consolidateMatchVotes } from './vote.service.js';

type MatchListQuery = {
  seasonId?: string;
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
    votes: match.votes.map((vote) => ({
      voterPlayer: vote.voterPlayer,
      mvpTarget: vote.mvpTarget,
      antiMvpTarget: vote.antiMvpTarget,
    })),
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

export async function listMatches(query: MatchListQuery) {
  const season = await resolveSeason(query.seasonId);
  const matches = await matchRepository.findManyBySeason(season.id);

  return {
    season: toSeasonDto(season),
    matches: matches.map(toMatchListItem),
  };
}

export async function getMatch(id: string) {
  const match = await getExistingMatch(id);
  return toMatchDetail(match);
}

export async function createMatch(input: CreateMatchInput) {
  const season = await resolveSeason(input.seasonId);

  await assertLineup(input.players, season.groupId);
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

  const match = await matchRepository.update(id, {
    date: input.date,
    location: input.location,
    status: input.status,
    whiteScore: input.whiteScore,
    blackScore: input.blackScore,
    chronicle: input.chronicle,
    mvpPlayerId: input.mvpPlayerId,
    antiMvpPlayerId: input.antiMvpPlayerId,
  });

  return toMatchDetail(match);
}

export async function finishMatch(id: string, input: FinishMatchInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  if (input.players) {
    await assertLineup(input.players, season.groupId);
  }

  await assertMatchPeople(input, season.groupId);

  const mvpPlayerId = input.mvpPlayerId === undefined ? existing.mvpPlayerId : input.mvpPlayerId;
  const antiMvpPlayerId =
    input.antiMvpPlayerId === undefined ? existing.antiMvpPlayerId : input.antiMvpPlayerId;

  await matchRepository.update(id, {
    status: 'FINISHED',
    whiteScore: input.whiteScore,
    blackScore: input.blackScore,
    chronicle: input.chronicle,
    mvpPlayerId,
    antiMvpPlayerId,
  });

  if (input.players) {
    await matchRepository.replacePlayers(id, toWriteLineup(input.players));
  }

  await consolidateMatchVotes(id);

  return getMatch(id);
}

export async function setTeams(id: string, input: SetMatchTeamsInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  await assertLineup(input.players, season.groupId);
  await matchRepository.replacePlayers(id, toWriteLineup(input.players));

  return getMatch(id);
}

export async function autoBalanceTeams(id: string, input: AutoBalanceTeamsInput) {
  const existing = await getExistingMatch(id);
  const season = await getMatchSeason(existing);

  const roster = await playerRepository.findManyByGroup(season.groupId);
  const requestedIds = input.playerIds;

  const selected = requestedIds ? roster.filter((player) => requestedIds.includes(player.id)) : roster;

  if (selected.length < 2) {
    throw new BadRequestError('São necessários pelo menos 2 jogadores para montar os times');
  }

  if (requestedIds && selected.length !== requestedIds.length) {
    throw new BadRequestError('Um ou mais jogadores informados não pertencem ao grupo');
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

  return getMatch(id);
}

export async function deleteMatch(id: string) {
  await getExistingMatch(id);
  await matchRepository.remove(id);
}
