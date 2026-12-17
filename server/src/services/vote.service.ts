import { BadRequestError, NotFoundError } from '../lib/errors.js';
import * as matchRepository from '../repositories/match.repository.js';
import * as voteRepository from '../repositories/match-vote.repository.js';
import type { VoteWithPlayers } from '../repositories/match-vote.repository.js';
import type { SubmitVoteInput } from '../schemas/match-vote.schema.js';

type VoteTally = {
  player: NonNullable<VoteWithPlayers['mvpTarget']>;
  votes: number;
};

type VoteViewer = {
  playerId: string | null;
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

// Resposta só com o consolidado: identidade de quem votou nunca sai da API (voto secreto).
// `viewerHasVoted` diz apenas se o próprio espectador já enviou o voto.
// `progress` expõe quem enviou/quem falta entre os elegíveis (confirmados + escalados).
export async function getVotes(matchId: string, viewer?: { playerId: string | null }) {
  const match = await matchRepository.findById(matchId);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }

  const votes = await voteRepository.findByMatch(matchId);
  const mvpTally = tallyTargets(votes, 'mvp');
  const antiMvpTally = tallyTargets(votes, 'anti');

  const lineupIds = new Set(match.players.map((entry) => entry.playerId));
  const submittedIds = new Set(votes.map((vote) => vote.voterPlayerId));
  const eligible = match.presence.filter((entry) => lineupIds.has(entry.playerId));

  return {
    matchId,
    status: match.status,
    viewerHasVoted: Boolean(viewer?.playerId && submittedIds.has(viewer.playerId)),
    progress: {
      submitted: eligible
        .filter((entry) => submittedIds.has(entry.playerId))
        .map((entry) => entry.player),
      pending: eligible
        .filter((entry) => !submittedIds.has(entry.playerId))
        .map((entry) => entry.player),
    },
    tally: {
      mvp: mvpTally,
      anti: antiMvpTally,
    },
    mvpPlayer: match.mvpPlayer,
    antiMvpPlayer: match.antiMvpPlayer,
  };
}

type ConsolidateOverrides = {
  mvpPlayerId?: string | null;
  antiMvpPlayerId?: string | null;
};

// Sem desempate automático: empate exige escolha manual do Admin.
function resolveWinner(
  tally: VoteTally[],
  override: string | null | undefined,
  label: string,
): string | null {
  const top = tally.at(0);
  if (!top) {
    return null;
  }

  const tied = tally.filter((entry) => entry.votes === top.votes);

  if (tied.length > 1) {
    if (!override) {
      const names = tied.map((entry) => entry.player.name).join(', ');
      throw new BadRequestError(`Empate no ${label} (${top.votes} votos): escolha manualmente entre ${names}`);
    }
    if (!tied.some((entry) => entry.player.id === override)) {
      throw new BadRequestError(`Escolha inválida para ${label}: apenas os jogadores empatados podem vencer`);
    }
    return override;
  }

  return top.player.id;
}

export async function consolidateMatchVotes(matchId: string, overrides: ConsolidateOverrides = {}) {
  const votes = await voteRepository.findByMatch(matchId);
  if (votes.length === 0) {
    return null;
  }

  const mvpTally = tallyTargets(votes, 'mvp');
  const antiMvpTally = tallyTargets(votes, 'anti');

  const mvpPlayerId = resolveWinner(mvpTally, overrides.mvpPlayerId, 'MVP');
  const antiMvpPlayerId = resolveWinner(antiMvpTally, overrides.antiMvpPlayerId, 'MVP Inverso');

  await matchRepository.update(matchId, { mvpPlayerId, antiMvpPlayerId });

  return { mvpPlayerId, antiMvpPlayerId, mvpTally, antiMvpTally };
}

export async function submitVote(matchId: string, input: SubmitVoteInput, viewer: VoteViewer) {
  const match = await matchRepository.findById(matchId);
  if (!match) {
    throw new NotFoundError('Partida não encontrada');
  }

  // Janela de votos/estatísticas: só no estado FINISHED (aberta até o Admin fechar em CLOSED).
  if (match.status !== 'FINISHED') {
    throw new BadRequestError('Votação indisponível: a partida não está na janela de votos');
  }

  if (!viewer.playerId) {
    throw new BadRequestError('Vincule seu perfil para votar');
  }

  // Voto secreto: cada confirmado vota com o próprio perfil, sem representar terceiros.
  if (input.voterPlayerId !== viewer.playerId) {
    throw new BadRequestError('Voto secreto: vote com o seu próprio perfil');
  }

  const confirmed = new Set(match.presence.map((entry) => entry.playerId));
  const lineupIds = new Set(match.players.map((entry) => entry.playerId));

  // Regra estrita: voto só de confirmado + escalado. Sem presença, ninguém vota.
  if (!confirmed.has(input.voterPlayerId) || !lineupIds.has(input.voterPlayerId)) {
    throw new BadRequestError('Só jogadores confirmados e escalados votam');
  }

  const targetIds = [input.mvpTargetId, input.antiMvpTargetId].filter(
    (id): id is string => Boolean(id),
  );
  if (targetIds.some((id) => !confirmed.has(id) || !lineupIds.has(id))) {
    throw new BadRequestError('Voto só pode mirar jogadores confirmados e escalados na partida');
  }

  if (input.players) {
    const statIds = input.players.map((entry) => entry.playerId);
    if (new Set(statIds).size !== statIds.length) {
      throw new BadRequestError('Jogador repetido nos dados pós-partida');
    }
    const statAllowed = (id: string) => lineupIds.has(id) && confirmed.has(id);
    if (statIds.some((id) => !statAllowed(id))) {
      throw new BadRequestError('Estatísticas só para escalação confirmada na partida');
    }
    await voteRepository.updatePlayerStats(matchId, input.players);
  }

  await voteRepository.upsert(
    matchId,
    input.voterPlayerId,
    input.mvpTargetId ?? null,
    input.antiMvpTargetId ?? null,
  );

  await consolidateMatchVotes(matchId);

  return getVotes(matchId, viewer);
}
