export type PlayerPosition = 'GOL' | 'ZAG' | 'LAT' | 'VOL' | 'MEI' | 'ATA';
export type PlayerType = 'MENSALISTA' | 'AVULSO';
export type PlayerRole = 'ADMIN' | 'PLAYER';
export type Team = 'PRIMARY' | 'SECONDARY';
export type MatchStatus = 'DRAFT' | 'OPEN' | 'FINISHED' | 'CLOSED';
export type RankingSortBy = 'wins' | 'goals' | 'assists';
export type BadgeScope = 'SEASON' | 'CAREER';
export type BadgeTierName = 'GRAY' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export type PlayerSummary = {
  id: string;
  groupId: string;
  name: string;
  nickname: string | null;
  avatarUrl: string | null;
  position: PlayerPosition;
  type: PlayerType;
  role: PlayerRole;
  level: number;
};

export type Player = PlayerSummary & {
  createdAt: string;
  updatedAt: string;
};

export type AuthMeResponse = {
  email: string;
  player: Player | null;
  needsOnboarding: boolean;
};

export type Season = {
  id: string;
  groupId: string;
  name: string;
  year: number;
  isActive: boolean;
};

export type GroupSummary = {
  id: string;
  name: string;
  logoUrl: string | null;
  primaryTeamName: string;
  primaryTeamColor: string;
  primaryTeamLogoUrl: string | null;
  secondaryTeamName: string;
  secondaryTeamColor: string;
  secondaryTeamLogoUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Group = GroupSummary & {
  seasons: Season[];
  players: PlayerSummary[];
};

export type RankingRow = {
  rank: number;
  J: number;
  V: number;
  E: number;
  D: number;
  G: number;
  A: number;
  isLastMatchMvp: boolean;
  player: PlayerSummary;
};

export type RankingResponse = {
  season: Season;
  sortBy: RankingSortBy;
  players: RankingRow[];
  goalkeepers: GoalkeeperStats[];
};

export type MatchListItem = {
  id: string;
  seasonId: string;
  date: string;
  location: string;
  status: MatchStatus;
  whiteScore: number | null;
  blackScore: number | null;
  chronicle: string | null;
  mvpPlayer: PlayerSummary | null;
  antiMvpPlayer: PlayerSummary | null;
  presenceCount: number;
};

export type MatchesResponse = {
  season: Season;
  matches: MatchListItem[];
};

export type MatchPlayerEntry = {
  id: string;
  player: PlayerSummary;
  isGoalkeeper: boolean;
  goals: number;
  assists: number;
  goalsConcededAsGk: number;
};

export type MatchTeam = {
  team: Team;
  score: number | null;
  players: MatchPlayerEntry[];
};

export type MatchVote = {
  voterPlayer: PlayerSummary;
  mvpTarget: PlayerSummary | null;
  antiMvpTarget: PlayerSummary | null;
  createdAt?: string;
  id?: string;
};

export type VoteTallyEntry = {
  player: PlayerSummary;
  votes: number;
};

export type MatchVotesResponse = {
  matchId: string;
  status: MatchStatus;
  viewerHasVoted: boolean;
  progress: {
    submitted: PlayerSummary[];
    pending: PlayerSummary[];
  };
  tally: {
    mvp: VoteTallyEntry[];
    anti: VoteTallyEntry[];
  };
  mvpPlayer: PlayerSummary | null;
  antiMvpPlayer: PlayerSummary | null;
};

export type PendingMatchesResponse = {
  matches: MatchListItem[];
};

export type SubmitMatchVotePayload = {
  voterPlayerId: string;
  mvpTargetId?: string | null;
  antiMvpTargetId?: string | null;
  players?: Array<{ playerId: string; goals: number; assists: number }>;
};

export type MatchDetail = {
  id: string;
  seasonId: string;
  date: string;
  location: string;
  status: MatchStatus;
  whiteScore: number | null;
  blackScore: number | null;
  chronicle: string | null;
  mvpPlayer: PlayerSummary | null;
  antiMvpPlayer: PlayerSummary | null;
  teams: Record<Team, MatchTeam>;
  presence: PlayerSummary[];
};

export type MatchResult = 'V' | 'E' | 'D';

export type TeamGeneral = {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
};

export type IndividualTally = {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
};

export type PlayerAchievement = {
  badgeId: string;
  type: string;
  scope: BadgeScope;
  title: string;
  description: string;
  metric: string;
  target: number;
  current: number;
  progress: number;
  unlocked: boolean;
  tier: BadgeTierName | null;
  nextTier: BadgeTierName | null;
};

export type PlayerStats = {
  id: string;
  name: string;
  nickname: string | null;
  avatarUrl: string | null;
  position: PlayerPosition;
  type: PlayerType;
  level: number;
  totals: IndividualTally & { goalParticipations: number; mvps: number };
  byTeam: Record<Team, IndividualTally>;
  sequence: Array<{
    matchId: string;
    date: string;
    team: Team;
    result: MatchResult;
    goals: number;
    assists: number;
  }>;
  achievements: PlayerAchievement[];
};

export type StatsPlayerSummary = {
  player: {
    id: string;
    name: string;
    nickname: string | null;
    avatarUrl: string | null;
    position: PlayerPosition;
    type: PlayerType;
    role: PlayerRole;
    level: number;
  };
  J: number;
  V: number;
  E: number;
  D: number;
  G: number;
  A: number;
};

export type GoalkeeperTeamStats = {
  matches: number;
  goalsConceded: number;
};

export type GoalkeeperStats = {
  player: PlayerSummary;
  matches: number;
  goalsConceded: number;
  byTeam: Record<Team, GoalkeeperTeamStats>;
};

export type StatsResponse = {
  season: Season;
  month: string | null;
  general: { matches: number } & Record<Team, TeamGeneral>;
  player: PlayerStats | null;
  players: StatsPlayerSummary[];
  goalkeepers: GoalkeeperStats[];
};

export type PlayersResponse = {
  group: { id: string; name: string };
  players: Player[];
};

export type MatchPlayerInput = {
  playerId: string;
  team: Team;
  isGoalkeeper?: boolean;
  goals: number;
  assists: number;
  goalsConcededAsGk?: number;
};

export type CreateMatchPayload = {
  seasonId?: string;
  date: string;
  location: string;
  status?: MatchStatus;
  whiteScore?: number | null;
  blackScore?: number | null;
  chronicle?: string | null;
  mvpPlayerId?: string | null;
  antiMvpPlayerId?: string | null;
  players?: MatchPlayerInput[];
};

export type UpdateMatchPayload = {
  date?: string;
  location?: string;
  whiteScore?: number | null;
  blackScore?: number | null;
  chronicle?: string | null;
  mvpPlayerId?: string | null;
  antiMvpPlayerId?: string | null;
};

export type PlayerPayload = {
  name: string;
  nickname?: string;
  position: PlayerPosition;
  type: PlayerType;
  role: PlayerRole;
  level: number;
};

export type PlayerProfilePayload = {
  name?: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  position?: PlayerPosition;
};

export type GroupTeamsPayload = {
  primaryTeamName?: string;
  primaryTeamColor?: string;
  primaryTeamLogoUrl?: string | null;
  secondaryTeamName?: string;
  secondaryTeamColor?: string;
  secondaryTeamLogoUrl?: string | null;
};

export type BadgeTier = {
  id: string;
  badgeDefinitionId: string;
  tier: BadgeTierName;
  thresholdValue: number;
};

export type BadgeDefinition = {
  id: string;
  groupId: string;
  name: string;
  scope: BadgeScope;
  description: string | null;
  ruleType: string;
  ruleThreshold: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  tiers: BadgeTier[];
};

export type GroupBadgesUpdatePayload = {
  badges: Array<{
    id: string;
    isActive?: boolean;
    sortOrder?: number;
    tiers?: Array<{ tier: BadgeTierName; thresholdValue: number }>;
  }>;
};
