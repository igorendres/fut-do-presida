import 'dotenv/config';
import { PrismaClient, type Match, type Player, type Season } from '@prisma/client';

const prisma = new PrismaClient();

// Guard: seed APAGA o banco inteiro (clearDatabase). Só roda em localhost;
// contra banco remoto exige SEED_ALLOW_REMOTE=1 explícito.
function assertSeedTargetIsSafe() {
  const url = process.env.DATABASE_URL ?? '';
  const host = url.match(/^postgres(?:ql)?:\/\/[^@/]*@?([^/:?]+)/)?.[1] ?? 'desconhecido';
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';

  if (isLocal || process.env.SEED_ALLOW_REMOTE === '1') {
    return;
  }

  console.error(`[seed] BLOQUEADO — DATABASE_URL aponta para "${host}". Seed apaga TODOS os dados.`);
  console.error('[seed] Backup primeiro: npm run db:backup');
  console.error('[seed] Para forçar (só se tiver certeza): SEED_ALLOW_REMOTE=1 npm run db:seed');
  process.exit(1);
}

const GROUP_NAME = 'Fut do Presida';

type PlayerSeed = {
  name: string;
  nickname: string | null;
  position: 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA';
  type: 'MENSALISTA' | 'AVULSO';
  role: 'ADMIN' | 'PLAYER';
  level: number;
};

type MatchPlayerSeed = {
  name: string;
  team: 'PRIMARY' | 'SECONDARY';
  goals: number;
  assists: number;
  goalsConcededAsGk: number;
};

type MatchSeed = {
  date: string;
  location: string;
  status: 'DRAFT' | 'OPEN' | 'FINISHED' | 'CLOSED';
  whiteScore: number | null;
  blackScore: number | null;
  chronicle: string | null;
  mvp: string | null;
  antiMvp: string | null;
  players: MatchPlayerSeed[];
  votes: Array<{ voter: string; mvp: string | null; antiMvp: string | null }>;
};

type BadgeSeed = {
  name: string;
  scope: 'SEASON' | 'CAREER';
  description: string;
  ruleType:
    | 'goals'
    | 'assists'
    | 'matches'
    | 'wins'
    | 'mvps'
    | 'bestGoals'
    | 'unbeatenStreak'
    | 'antiMvps'
    | 'defensiveWins'
    | 'cleanSheetsGk';
  tiers: [number, number, number, number, number];
};

const PLAYERS: PlayerSeed[] = [
  { name: 'Bressan', nickname: 'Bressan', position: 'ATA', type: 'MENSALISTA', role: 'PLAYER', level: 5 },
  { name: 'Igor', nickname: 'Presida', position: 'MEI', type: 'MENSALISTA', role: 'ADMIN', level: 5 },
  { name: 'Prisco', nickname: null, position: 'ZAG', type: 'MENSALISTA', role: 'PLAYER', level: 3 },
  { name: 'Cargo', nickname: null, position: 'LAT', type: 'MENSALISTA', role: 'PLAYER', level: 3 },
  { name: 'Fresh', nickname: null, position: 'MEI', type: 'MENSALISTA', role: 'PLAYER', level: 4 },
  { name: 'Lipera', nickname: null, position: 'GOL', type: 'MENSALISTA', role: 'PLAYER', level: 4 },
  { name: 'Tico de Ouro', nickname: 'Tico', position: 'ATA', type: 'MENSALISTA', role: 'PLAYER', level: 4 },
  { name: 'Antonio', nickname: null, position: 'ZAG', type: 'AVULSO', role: 'PLAYER', level: 2 },
  { name: 'Bocuoita', nickname: null, position: 'LAT', type: 'MENSALISTA', role: 'PLAYER', level: 3 },
  { name: 'Lukaku', nickname: null, position: 'ATA', type: 'MENSALISTA', role: 'PLAYER', level: 4 },
  { name: 'Lipmalvadinh', nickname: 'Lip', position: 'MEI', type: 'AVULSO', role: 'PLAYER', level: 3 },
  { name: 'João', nickname: null, position: 'ZAG', type: 'MENSALISTA', role: 'PLAYER', level: 2 },
  { name: 'Castilho', nickname: null, position: 'LAT', type: 'AVULSO', role: 'PLAYER', level: 2 },
  { name: 'Pedro', nickname: null, position: 'GOL', type: 'MENSALISTA', role: 'PLAYER', level: 3 },
  { name: 'Unhamen', nickname: null, position: 'MEI', type: 'MENSALISTA', role: 'PLAYER', level: 3 },
];

const MATCHES: MatchSeed[] = [
  {
    date: '2026-11-07T20:00:00-03:00',
    location: 'Arena Fut do Presida',
    status: 'FINISHED',
    whiteScore: 7,
    blackScore: 5,
    chronicle: 'Jogo aberto, decidido no fim com hat-trick de Bressan.',
    mvp: 'Bressan',
    antiMvp: 'Prisco',
    players: [
      { name: 'Bressan', team: 'PRIMARY', goals: 3, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Igor', team: 'PRIMARY', goals: 2, assists: 3, goalsConcededAsGk: 0 },
      { name: 'Cargo', team: 'PRIMARY', goals: 1, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Fresh', team: 'PRIMARY', goals: 1, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Lipera', team: 'PRIMARY', goals: 0, assists: 0, goalsConcededAsGk: 5 },
      { name: 'Tico de Ouro', team: 'SECONDARY', goals: 2, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Lukaku', team: 'SECONDARY', goals: 2, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Lipmalvadinh', team: 'SECONDARY', goals: 1, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Prisco', team: 'SECONDARY', goals: 0, assists: 0, goalsConcededAsGk: 0 },
      { name: 'Pedro', team: 'SECONDARY', goals: 0, assists: 0, goalsConcededAsGk: 7 },
    ],
    votes: [
      { voter: 'Igor', mvp: 'Bressan', antiMvp: 'Prisco' },
      { voter: 'Bressan', mvp: 'Igor', antiMvp: 'Pedro' },
      { voter: 'Cargo', mvp: 'Bressan', antiMvp: 'Prisco' },
    ],
  },
  {
    date: '2026-11-21T20:00:00-03:00',
    location: 'Arena Fut do Presida',
    status: 'FINISHED',
    whiteScore: 4,
    blackScore: 6,
    chronicle: 'Time secundário virou no segundo tempo com Igor comandando.',
    mvp: 'Igor',
    antiMvp: 'Castilho',
    players: [
      { name: 'Tico de Ouro', team: 'PRIMARY', goals: 2, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Unhamen', team: 'PRIMARY', goals: 1, assists: 2, goalsConcededAsGk: 0 },
      { name: 'João', team: 'PRIMARY', goals: 1, assists: 0, goalsConcededAsGk: 0 },
      { name: 'Castilho', team: 'PRIMARY', goals: 0, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Lipera', team: 'PRIMARY', goals: 0, assists: 0, goalsConcededAsGk: 6 },
      { name: 'Bressan', team: 'SECONDARY', goals: 2, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Igor', team: 'SECONDARY', goals: 2, assists: 3, goalsConcededAsGk: 0 },
      { name: 'Antonio', team: 'SECONDARY', goals: 1, assists: 0, goalsConcededAsGk: 0 },
      { name: 'Bocuoita', team: 'SECONDARY', goals: 1, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Pedro', team: 'SECONDARY', goals: 0, assists: 0, goalsConcededAsGk: 4 },
    ],
    votes: [
      { voter: 'Igor', mvp: 'Bressan', antiMvp: 'Castilho' },
      { voter: 'Bressan', mvp: 'Igor', antiMvp: 'João' },
      { voter: 'Tico de Ouro', mvp: 'Igor', antiMvp: 'Castilho' },
    ],
  },
  {
    date: '2026-12-05T20:00:00-03:00',
    location: 'Arena Fut do Presida',
    status: 'FINISHED',
    whiteScore: 9,
    blackScore: 7,
    chronicle: 'Lukaku inspirado: quatro gols e vitória apertada do time primário.',
    mvp: 'Lukaku',
    antiMvp: 'Lipmalvadinh',
    players: [
      { name: 'Lukaku', team: 'PRIMARY', goals: 4, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Fresh', team: 'PRIMARY', goals: 2, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Cargo', team: 'PRIMARY', goals: 1, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Unhamen', team: 'PRIMARY', goals: 1, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Prisco', team: 'PRIMARY', goals: 1, assists: 0, goalsConcededAsGk: 0 },
      { name: 'Lipera', team: 'PRIMARY', goals: 0, assists: 0, goalsConcededAsGk: 7 },
      { name: 'Bressan', team: 'SECONDARY', goals: 3, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Tico de Ouro', team: 'SECONDARY', goals: 2, assists: 2, goalsConcededAsGk: 0 },
      { name: 'Igor', team: 'SECONDARY', goals: 1, assists: 3, goalsConcededAsGk: 0 },
      { name: 'Lipmalvadinh', team: 'SECONDARY', goals: 1, assists: 1, goalsConcededAsGk: 0 },
      { name: 'Pedro', team: 'SECONDARY', goals: 0, assists: 0, goalsConcededAsGk: 9 },
    ],
    votes: [
      { voter: 'Igor', mvp: 'Lukaku', antiMvp: 'Lipmalvadinh' },
      { voter: 'Bressan', mvp: 'Lukaku', antiMvp: 'Pedro' },
      { voter: 'Fresh', mvp: 'Igor', antiMvp: 'Lipmalvadinh' },
    ],
  },
  {
    date: '2026-12-19T20:00:00-03:00',
    location: 'Arena Fut do Presida',
    status: 'OPEN',
    whiteScore: null,
    blackScore: null,
    chronicle: null,
    mvp: null,
    antiMvp: null,
    players: [],
    votes: [],
  },
];

const BADGES: BadgeSeed[] = [
  {
    name: 'Artilheiro',
    scope: 'SEASON',
    description: 'Gols marcados na temporada.',
    ruleType: 'goals',
    tiers: [1, 5, 10, 20, 40],
  },
  {
    name: 'Garçom',
    scope: 'SEASON',
    description: 'Assistências distribuídas na temporada.',
    ruleType: 'assists',
    tiers: [1, 5, 10, 20, 40],
  },
  {
    name: 'Presença',
    scope: 'CAREER',
    description: 'Partidas disputadas pelo grupo.',
    ruleType: 'matches',
    tiers: [1, 10, 25, 50, 100],
  },
  {
    name: 'Vencedor',
    scope: 'CAREER',
    description: 'Vitórias conquistadas pelo grupo.',
    ruleType: 'wins',
    tiers: [1, 5, 15, 30, 60],
  },
  {
    name: 'Craque da Pelada',
    scope: 'SEASON',
    description: 'Vezes eleito MVP da partida.',
    ruleType: 'mvps',
    tiers: [1, 2, 5, 10, 20],
  },
  {
    name: 'Iluminado',
    scope: 'SEASON',
    description: 'Gols em uma única partida.',
    ruleType: 'bestGoals',
    tiers: [1, 2, 3, 4, 5],
  },
  {
    name: 'Invencibilidade',
    scope: 'SEASON',
    description: 'Maior sequência de partidas sem derrota.',
    ruleType: 'unbeatenStreak',
    tiers: [2, 4, 6, 10, 15],
  },
  {
    name: 'Freguês do Bola Murcha',
    scope: 'SEASON',
    description: 'Vezes eleito MVP Inverso (pior da partida).',
    ruleType: 'antiMvps',
    tiers: [1, 2, 4, 7, 10],
  },
  {
    name: 'Cão de Guarda',
    scope: 'SEASON',
    description: 'Vitórias na defesa (ZAG/LAT) com placar elástico ou defesa sólida.',
    ruleType: 'defensiveWins',
    tiers: [2, 5, 10, 20, 35],
  },
  {
    name: 'Muralha',
    scope: 'SEASON',
    description: 'Jogos como goleiro sem sofrer gols.',
    ruleType: 'cleanSheetsGk',
    tiers: [1, 3, 6, 12, 20],
  },
];

const TIER_NAMES = ['GRAY', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const;

async function clearDatabase() {
  await prisma.matchVote.deleteMany();
  await prisma.matchPlayer.deleteMany();
  await prisma.match.deleteMany();
  await prisma.badgeTier.deleteMany();
  await prisma.badgeDefinition.deleteMany();
  await prisma.player.deleteMany();
  await prisma.season.deleteMany();
  await prisma.group.deleteMany();
}

async function createPlayers(groupId: string) {
  const players = await Promise.all(
    PLAYERS.map((player) =>
      prisma.player.create({
        data: {
          groupId,
          name: player.name,
          nickname: player.nickname,
          position: player.position,
          type: player.type,
          role: player.role,
          level: player.level,
        },
      }),
    ),
  );

  return new Map(players.map((player) => [player.name, player]));
}

function playerId(players: Map<string, Player>, name: string): string {
  const player = players.get(name);
  if (!player) {
    throw new Error(`Jogador não encontrado no seed: ${name}`);
  }
  return player.id;
}

async function createMatch(season: Season, players: Map<string, Player>, seed: MatchSeed): Promise<Match> {
  const match = await prisma.match.create({
    data: {
      seasonId: season.id,
      date: new Date(seed.date),
      location: seed.location,
      status: seed.status,
      whiteScore: seed.whiteScore,
      blackScore: seed.blackScore,
      chronicle: seed.chronicle,
      mvpPlayerId: seed.mvp ? playerId(players, seed.mvp) : null,
      antiMvpPlayerId: seed.antiMvp ? playerId(players, seed.antiMvp) : null,
    },
  });

  if (seed.players.length > 0) {
    await prisma.matchPlayer.createMany({
      data: seed.players.map((entry) => {
        const player = players.get(entry.name);
        if (!player) {
          throw new Error(`Jogador não encontrado no seed: ${entry.name}`);
        }

        return {
          matchId: match.id,
          playerId: player.id,
          team: entry.team,
          isGoalkeeper: player.position === 'GOL',
          goals: entry.goals,
          assists: entry.assists,
          goalsConcededAsGk: entry.goalsConcededAsGk,
        };
      }),
    });
  }

  if (seed.votes.length > 0) {
    await prisma.matchVote.createMany({
      data: seed.votes.map((vote) => ({
        matchId: match.id,
        voterPlayerId: playerId(players, vote.voter),
        mvpTargetId: vote.mvp ? playerId(players, vote.mvp) : null,
        antiMvpTargetId: vote.antiMvp ? playerId(players, vote.antiMvp) : null,
      })),
    });
  }

  return match;
}

async function createBadges(groupId: string) {
  for (const [index, badge] of BADGES.entries()) {
    await prisma.badgeDefinition.create({
      data: {
        groupId,
        name: badge.name,
        scope: badge.scope,
        description: badge.description,
        ruleType: badge.ruleType,
        ruleThreshold: badge.tiers[0],
        sortOrder: index,
        tiers: {
          create: badge.tiers.map((thresholdValue, tierIndex) => ({
            tier: TIER_NAMES[tierIndex] ?? 'GRAY',
            thresholdValue,
          })),
        },
      },
    });
  }
}

async function main() {
  assertSeedTargetIsSafe();
  await clearDatabase();

  const group = await prisma.group.create({
    data: {
      name: GROUP_NAME,
      logoUrl: null,
      primaryTeamName: 'Branco',
      primaryTeamColor: '#FFFFFF',
      primaryTeamLogoUrl: null,
      secondaryTeamName: 'Preto',
      secondaryTeamColor: '#DAA520',
      secondaryTeamLogoUrl: null,
      isActive: true,
    },
  });

  const season = await prisma.season.create({
    data: { groupId: group.id, name: 'Temporada 2026', year: 2026, isActive: true },
  });

  const players = await createPlayers(group.id);

  for (const seed of MATCHES) {
    await createMatch(season, players, seed);
  }

  await createBadges(group.id);

  const [matchCount, badgeCount] = await Promise.all([
    prisma.match.count(),
    prisma.badgeDefinition.count(),
  ]);

  console.log(
    `[seed] ${GROUP_NAME} pronto: ${players.size} jogadores, ${matchCount} partidas, ${badgeCount} badges.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('[seed] falhou', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
