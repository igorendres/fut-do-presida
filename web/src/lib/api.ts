import type {
  AuthMeResponse,
  BadgeDefinition,
  CreateMatchPayload,
  Group,
  GroupBadgesUpdatePayload,
  GroupSummary,
  GroupTeamsPayload,
  MatchDetail,
  MatchPlayerInput,
  MatchStatus,
  MatchesResponse,
  MatchVotesResponse,
  PendingMatchesResponse,
  Player,
  PlayerPayload,
  PlayerProfilePayload,
  PlayersResponse,
  RankingResponse,
  RankingSortBy,
  StatsResponse,
  SubmitMatchVotePayload,
  UpdateMatchPayload,
} from '@/types/api';
import { getAccessToken } from '@/lib/supabase';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ErrorBody = {
  error?: string;
  issues?: Array<{ message?: string }>;
  details?: unknown;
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
  const isFormData = init?.body instanceof FormData;
  if (!headers.has('Content-Type') && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }

  const token = await getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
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
    throw new ApiError(response.status, errorMessage(body, response.status), body.details);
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

export function getMe() {
  return request<AuthMeResponse>('/auth/me');
}

export function onboard(payload: {
  name: string;
  nickname: string;
  position: string;
  ignorePlayerId?: string;
}) {
  return request<Player>('/auth/onboarding', { method: 'POST', body: JSON.stringify(payload) });
}

export function linkPlayer(playerId: string) {
  return request<Player>('/auth/link', { method: 'POST', body: JSON.stringify({ playerId }) });
}

export function uploadPlayerAvatar(id: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return request<Player>(`/players/${id}/avatar`, { method: 'POST', body: form });
}

export function getMatches(seasonId?: string) {
  return request<MatchesResponse>(`/matches${query({ seasonId })}`);
}

// Partidas FINISHED com stats pendentes do usuário logado (banner da tela principal).
export function getPendingMatches() {
  return request<PendingMatchesResponse>('/matches/pending');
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

export function updateMatch(id: string, payload: UpdateMatchPayload) {
  return request<MatchDetail>(`/matches/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

// Transição manual da máquina de estados (DRAFT -> OPEN -> FINISHED -> CLOSED), só Admin.
// Em empate de MVP/MVP Inverso, `mvpPlayerId`/`antiMvpPlayerId` trazem a escolha manual.
export function updateMatchStatus(
  id: string,
  status: MatchStatus,
  overrides?: { mvpPlayerId?: string | null; antiMvpPlayerId?: string | null },
) {
  return request<MatchDetail>(`/matches/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, ...overrides }),
  });
}

export function setMatchPresence(id: string, playerId: string, present: boolean) {
  return request<MatchDetail>(`/matches/${id}/presence`, {
    method: 'PUT',
    body: JSON.stringify({ playerId, present }),
  });
}

// Apagar partida (Admin): cascata remove escalação, presença e votos.
export function deleteMatch(id: string) {
  return request<void>(`/matches/${id}`, { method: 'DELETE' });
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

export function getStats(params: { seasonId?: string; month?: string } = {}) {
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
