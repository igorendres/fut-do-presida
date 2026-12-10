import type {
  BadgeDefinition,
  CreateMatchPayload,
  FinishMatchPayload,
  Group,
  GroupBadgesUpdatePayload,
  GroupSummary,
  GroupTeamsPayload,
  MatchDetail,
  MatchPlayerInput,
  MatchesResponse,
  MatchVotesResponse,
  Player,
  PlayerPayload,
  PlayerProfilePayload,
  PlayersResponse,
  RankingResponse,
  RankingSortBy,
  StatsResponse,
  SubmitMatchVotePayload,
} from '@/types/api';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ErrorBody = {
  error?: string;
  issues?: Array<{ message?: string }>;
};

function errorMessage(body: ErrorBody, status: number): string {
  const issue = body.issues?.[0]?.message;
  if (issue) {
    return issue;
  }
  return body.error ?? `Erro ${status} na API`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let body: ErrorBody = {};
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      body = {};
    }
    throw new ApiError(response.status, errorMessage(body, response.status));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      search.set(key, value);
    }
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export function getRanking(params: { seasonId?: string; sortBy?: RankingSortBy } = {}) {
  return request<RankingResponse>(`/ranking${query(params)}`);
}

export function getMatches(seasonId?: string) {
  return request<MatchesResponse>(`/matches${query({ seasonId })}`);
}

export function getMatch(id: string) {
  return request<MatchDetail>(`/matches/${id}`);
}

export function createMatch(payload: CreateMatchPayload) {
  return request<MatchDetail>('/matches', { method: 'POST', body: JSON.stringify(payload) });
}

export function autoBalanceTeams(id: string, teamSize?: number) {
  return request<MatchDetail>(`/matches/${id}/teams/auto-balance`, {
    method: 'POST',
    body: JSON.stringify({ teamSize }),
  });
}

export function setMatchTeams(id: string, players: MatchPlayerInput[]) {
  return request<MatchDetail>(`/matches/${id}/teams`, {
    method: 'PUT',
    body: JSON.stringify({ players }),
  });
}

export function finishMatch(id: string, payload: FinishMatchPayload) {
  return request<MatchDetail>(`/matches/${id}/finish`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getMatchVotes(id: string) {
  return request<MatchVotesResponse>(`/matches/${id}/votes`);
}

export function submitMatchVote(id: string, payload: SubmitMatchVotePayload) {
  return request<MatchVotesResponse>(`/matches/${id}/votes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getStats(params: { seasonId?: string; month?: string; playerId?: string } = {}) {
  return request<StatsResponse>(`/stats${query(params)}`);
}

export function getPlayers(groupId?: string) {
  return request<PlayersResponse>(`/players${query({ groupId })}`);
}

export function createPlayer(payload: PlayerPayload) {
  return request<Player>('/players', { method: 'POST', body: JSON.stringify(payload) });
}

export function updatePlayer(id: string, payload: Partial<PlayerPayload>) {
  return request<Player>(`/players/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function updatePlayerProfile(id: string, payload: PlayerProfilePayload) {
  return request<Player>(`/players/${id}/profile`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function getGroups() {
  return request<GroupSummary[]>('/groups');
}

export function getActiveGroup() {
  return request<Group>('/groups/active');
}

export function activateGroup(id: string) {
  return request<Group>(`/groups/${id}/activate`, { method: 'PATCH' });
}

export function updateGroupTeams(id: string, payload: GroupTeamsPayload) {
  return request<Group>(`/groups/${id}/teams`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function getGroupBadges(groupId: string, playerId: string) {
  return request<BadgeDefinition[]>(`/groups/${groupId}/badges`, {
    headers: { 'x-player-id': playerId },
  });
}

export function updateGroupBadges(groupId: string, playerId: string, payload: GroupBadgesUpdatePayload) {
  return request<BadgeDefinition[]>(`/groups/${groupId}/badges`, {
    method: 'PUT',
    headers: { 'x-player-id': playerId },
    body: JSON.stringify(payload),
  });
}
