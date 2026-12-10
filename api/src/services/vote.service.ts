import { BadRequestError, NotFoundError } from '../lib/errors.js';
import * as matchRepository from '../repositories/match.repository.js';
import * as voteRepository from '../repositories/match-vote.repository.js';
import type { VoteWithPlayers } from '../repositories/match-vote.repository.js';
import * as playerRepository from '../repositories/player.repository.js';
import * as seasonRepository from '../repositories/season.repository.js';
import type { SubmitVoteInput } from '../schemas/match-vote.schema.js';

type VoteTally = {
  player: NonNullable<VoteWithPlayers['mvpTarget']>;
  votes: number;
};

function tallyTargets(votes: VoteWithPlayers[], target: 'mvp' | 'anti') {
  const counter = new Map<string, VoteTally>();

  for (const vote of votes) {
    const player = target === 'mvp' ? vote.mvpTarget : vote.antiMvpTarget;
    if (!player) {
      continue;
    }

    const current = counter.get(player.id);
    counter.set(player.id, { player, votes: (current?.votes ?? 0) + 1 });
  }

  return [...counter.values()].sort(
    (left, right) => right.votes - left.votes || left.player.name.localeCompare(right.player.name, 'pt-BR'),
  );
}

function toVoteDto(vote: VoteWithPlayers) {
  return {
    id: vote.id,
    voterPlayer: vote.voterPlayer,
    mvpTarget: vote.mvpTarget,
    antiMvpTarget: vote.antiMvpTarget,
    createdAt: vote.createdAt,
  };
}

export async function getVotes(matchId: string) {
  const match = await matchRepository.findById(matchId);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }

  const votes = await voteRepository.findByMatch(matchId);
  const mvpTally = tallyTargets(votes, 'mvp');
  const antiMvpTally = tallyTargets(votes, 'anti');

  return {
    matchId,
    status: match.status,
    votes: votes.map(toVoteDto),
    tally: {
      mvp: mvpTally,
      antiMvp: antiMvpTally,
    },
    mvpPlayer: match.mvpPlayer,
    antiMvpPlayer: match.antiMvpPlayer,
  };
}

async function assertLineupPlayers(matchId: string, groupId: string, playerIds: string[]) {
  const match = await matchRepository.findById(matchId);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }

  const lineupIds = new Set(match.players.map((entry) => entry.playerId));
  const outsiders = playerIds.filter((id) => !lineupIds.has(id));
  if (outsiders.length > 0) {
    throw new BadRequestError('Voto contém jogador fora da escalação da partida');
  }

  const players = await playerRepository.findByIds(playerIds);
  if (players.some((player) => player.groupId !== groupId)) {
    throw new BadRequestError('Voto contém jogador de outro grupo');
  }
}

export async function consolidateMatchVotes(matchId: string) {
  const votes = await voteRepository.findByMatch(matchId);
  if (votes.length === 0) {
    return null;
  }

  const mvpTally = tallyTargets(votes, 'mvp');
  const antiMvpTally = tallyTargets(votes, 'anti');

  const mvpPlayerId = mvpTally.at(0)?.player.id ?? null;
  const antiMvpPlayerId = antiMvpTally.at(0)?.player.id ?? null;

  await matchRepository.update(matchId, { mvpPlayerId, antiMvpPlayerId });

  return { mvpPlayerId, antiMvpPlayerId, mvpTally, antiMvpTally };
}

export async function submitVote(matchId: string, input: SubmitVoteInput) {
  const match = await matchRepository.findById(matchId);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }

  const season = await seasonRepository.findById(match.seasonId);
  if (!season) {
    throw new NotFoundError('Temporada da partida não encontrada');
  }

  const targetIds = [input.voterPlayerId, input.mvpTargetId, input.antiMvpTargetId].filter(
    (id): id is string => Boolean(id),
  );
  await assertLineupPlayers(matchId, season.groupId, [...new Set(targetIds)]);

  if (input.players) {
    const statIds = input.players.map((entry) => entry.playerId);
    if (new Set(statIds).size !== statIds.length) {
      throw new BadRequestError('Jogador repetido nos dados pós-partida');
    }
    await assertLineupPlayers(matchId, season.groupId, statIds);
    await voteRepository.updatePlayerStats(matchId, input.players);
  }

  await voteRepository.upsert(
    matchId,
    input.voterPlayerId,
    input.mvpTargetId ?? null,
    input.antiMvpTargetId ?? null,
  );

  await consolidateMatchVotes(matchId);

  return getVotes(matchId);
}
