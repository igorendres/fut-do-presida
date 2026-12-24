// Importação idempotente de dados reais (Fut do Presida) — chave = NOME.
// Uso:
//   npx tsx prisma/import-real-data.ts --file=prisma/import-template.json [--clean] [--dry-run]
//   npx tsx prisma/import-real-data.ts --file=prisma/import-players.csv [--clean] [--dry-run]
//
// Identidade do jogador = nome (apelido do app anterior), comparado sem
// caixa/espaços extras ("gabriel" == "Gabriel"). Email é opcional e nunca
// usado como referência; fica pronto p/ login futuro herdar histórico.
//
// Idempotência:
//   - Grupo     -> upsert por name (config estrutural existente NUNCA é sobrescrita).
//   - Temporada -> upsert por (groupId, year).
//   - Jogador   -> upsert por nome normalizado (case-insensitive); stats legados
//                  (J/V/E/D/G/A) e posição/avatar vindos do arquivo.
//   - Partida   -> busca por (seasonId, date); children (escalação/votos) recriados.
//   - Badges    -> só cria as que faltam; thresholds existentes preservados.
//
// --clean remove dados genéricos de teste (partidas da temporada + jogadores sem
// email sem escalação), mantendo Group, Season, BadgeDefinition e BadgeTier.
//
// Rankings, saldo de goleiros e badges são DERIVADOS (ranking.service/stats.service)
// e somam os stats legados com os dados ao vivo; o script sincroniza isGoalkeeper
// e imprime verificação pós-importação.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { PrismaClient, type Player } from '@prisma/client';
import {
  importFileSchema,
  type ImportBadge,
  type ImportFile,
  type ImportLegacyStats,
  type ImportMatch,
  type ImportPlayer,
} from './import-schemas.js';

const prisma = new PrismaClient();

type Options = {
  file: string;
  clean: boolean;
  dryRun: boolean;
  seasonName?: string;
  seasonYear?: number;
};

type IndexedPlayer = { id: string; name: string; position: string };

type PlayerIndex = {
  byKey: Map<string, IndexedPlayer>;
  created: number;
  updated: number;
};

type ImportResult = { created: number; updated: number };

const TIER_NAMES = ['GRAY', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const;

const LEGACY_FIELDS: Array<{ field: keyof ImportLegacyStats; column: string }> = [
  { field: 'matches', column: 'legacyMatches' },
  { field: 'wins', column: 'legacyWins' },
  { field: 'draws', column: 'legacyDraws' },
  { field: 'losses', column: 'legacyLosses' },
  { field: 'goals', column: 'legacyGoals' },
  { field: 'assists', column: 'legacyAssists' },
  { field: 'gkMatches', column: 'legacyGkMatches' },
  { field: 'gkConceded', column: 'legacyGkConceded' },
  { field: 'gkConcededPrimary', column: 'legacyGkConcededPrimary' },
  { field: 'gkConcededSecondary', column: 'legacyGkConcededSecondary' },
];

const DEFAULT_BADGES: ImportBadge[] = [
  { name: 'Artilheiro', scope: 'SEASON', description: 'Gols marcados na temporada.', ruleType: 'goals', tiers: tierList([1, 5, 10, 20, 40]) },
  { name: 'Garçom', scope: 'SEASON', description: 'Assistências distribuídas na temporada.', ruleType: 'assists', tiers: tierList([1, 5, 10, 20, 40]) },
  { name: 'Presença', scope: 'CAREER', description: 'Partidas disputadas pelo grupo.', ruleType: 'matches', tiers: tierList([1, 10, 25, 50, 100]) },
  { name: 'Vencedor', scope: 'CAREER', description: 'Vitórias conquistadas pelo grupo.', ruleType: 'wins', tiers: tierList([1, 5, 15, 30, 60]) },
  { name: 'Craque da Pelada', scope: 'SEASON', description: 'Vezes eleito MVP da partida.', ruleType: 'mvps', tiers: tierList([1, 2, 5, 10, 20]) },
  { name: 'Iluminado', scope: 'SEASON', description: 'Gols em uma única partida.', ruleType: 'bestGoals', tiers: tierList([1, 2, 3, 4, 5]) },
  { name: 'Invencibilidade', scope: 'SEASON', description: 'Maior sequência de partidas sem derrota.', ruleType: 'unbeatenStreak', tiers: tierList([2, 4, 6, 10, 15]) },
  { name: 'Freguês do Bola Murcha', scope: 'SEASON', description: 'Vezes eleito MVP Inverso (pior da partida).', ruleType: 'antiMvps', tiers: tierList([1, 2, 4, 7, 10]) },
  { name: 'Cão de Guarda', scope: 'SEASON', description: 'Vitórias na defesa (ZAG/LAT) com placar elástico ou defesa sólida.', ruleType: 'defensiveWins', tiers: tierList([2, 5, 10, 20, 35]) },
  { name: 'Muralha', scope: 'SEASON', description: 'Jogos como goleiro sem sofrer gols.', ruleType: 'cleanSheetsGk', tiers: tierList([1, 3, 6, 12, 20]) },
];

function tierList(values: number[]) {
  return values.map((thresholdValue, index) => ({
    tier: TIER_NAMES[index] ?? 'GRAY',
    thresholdValue,
  }));
}

function normalizeKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function parseArgs(argv: string[]): Options {
  const options: Options = { file: 'prisma/import-template.json', clean: false, dryRun: false };

  for (const arg of argv) {
    if (arg === '--clean') {
      options.clean = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg.startsWith('--file=')) {
      options.file = arg.slice('--file='.length);
    } else if (arg.startsWith('--season-year=')) {
      options.seasonYear = Number(arg.slice('--season-year='.length));
    } else if (arg.startsWith('--season-name=')) {
      options.seasonName = arg.slice('--season-name='.length);
    } else {
      throw new Error(`Argumento desconhecido: ${arg}`);
    }
  }

  return options;
}

type ZodLikeError = { issues: Array<{ path: PropertyKey[]; message: string }> };

function isZodLikeError(error: unknown): error is ZodLikeError {
  if (typeof error !== 'object' || error === null || !('issues' in error)) {
    return false;
  }
  return Array.isArray((error as { issues: unknown }).issues);
}

function formatIssues(error: ZodLikeError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(raiz)'}: ${issue.message}`)
    .join('\n');
}

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];

    if (quoted) {
      if (char === '"' && content[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[index + 1] === '\n') {
        index += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((value) => value.trim() !== ''));
}

const CSV_STAT_COLUMNS: Array<{ column: string; field: keyof ImportLegacyStats }> = [
  { column: 'matches', field: 'matches' },
  { column: 'wins', field: 'wins' },
  { column: 'draws', field: 'draws' },
  { column: 'losses', field: 'losses' },
  { column: 'goals', field: 'goals' },
  { column: 'assists', field: 'assists' },
  { column: 'gkmatches', field: 'gkMatches' },
  { column: 'gkconceded', field: 'gkConceded' },
  { column: 'gkconcededprimary', field: 'gkConcededPrimary' },
  { column: 'gkconcededsecondary', field: 'gkConcededSecondary' },
];

function csvToImportFile(path: string, options: Options): ImportFile {
  const [header, ...rows] = parseCsv(readFileSync(path, 'utf8'));
  if (!header) {
    throw new Error('CSV vazio: use o cabeçalho name,fullName,position,...');
  }

  const columns = header.map((value) => value.trim());
  if (!columns.includes('name')) {
    throw new Error('CSV sem coluna obrigatória: name');
  }

  const players = rows.map((row) => {
    const entry: Record<string, string> = {};
    columns.forEach((column, index) => {
      entry[column.toLowerCase()] = (row[index] ?? '').trim();
    });

    const stats: Record<string, number> = {};
    for (const { column, field } of CSV_STAT_COLUMNS) {
      if (entry[column]) {
        stats[field] = Number(entry[column]);
      }
    }

    return {
      name: entry.name ?? '',
      fullName: entry.fullname || null,
      email: entry.email || undefined,
      avatarUrl: entry.avatarurl || undefined,
      position: entry.position || undefined,
      type: entry.type || undefined,
      role: entry.role || undefined,
      level: entry.level || undefined,
      stats: Object.keys(stats).length > 0 ? stats : undefined,
    };
  });

  const year = options.seasonYear ?? new Date().getFullYear();

  return importFileSchema.parse({
    season: { name: options.seasonName ?? `Temporada ${year}`, year, isActive: true },
    players,
    matches: [],
    badges: [],
  });
}

function loadImportFile(options: Options): ImportFile {
  const path = resolve(process.cwd(), options.file);

  try {
    if (extname(path).toLowerCase() === '.csv') {
      return csvToImportFile(path, options);
    }

    return importFileSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`JSON inválido em ${path}: ${error.message}`);
    }
    if (isZodLikeError(error)) {
      throw new Error(`Dados de importação inválidos:\n${formatIssues(error)}`);
    }
    throw error;
  }
}

async function ensureGroup(input: ImportFile['group']) {
  const existing = await prisma.group.findUnique({ where: { name: input.name } });
  if (existing) {
    // Config estrutural (cores, nomes de time, logo) preservada como está.
    return existing;
  }

  return prisma.group.create({
    data: {
      name: input.name,
      primaryTeamName: input.primaryTeamName ?? 'Branco',
      primaryTeamColor: input.primaryTeamColor ?? '#FFFFFF',
      secondaryTeamName: input.secondaryTeamName ?? 'Preto',
      secondaryTeamColor: input.secondaryTeamColor ?? '#DAA520',
      isActive: true,
    },
  });
}

async function ensureSeason(groupId: string, input: ImportFile['season']) {
  const existing = await prisma.season.findUnique({
    where: { groupId_year: { groupId, year: input.year } },
  });

  if (existing) {
    if (existing.isActive !== input.isActive) {
      await prisma.season.update({ where: { id: existing.id }, data: { isActive: input.isActive } });
    }
    return existing;
  }

  return prisma.season.create({
    data: { groupId, name: input.name, year: input.year, isActive: input.isActive },
  });
}

function registerPlayer(index: PlayerIndex, player: { id: string; name: string; position: string }, aliases: string[]) {
  for (const alias of [player.name, ...aliases]) {
    if (alias) {
      index.byKey.set(normalizeKey(alias), player);
    }
  }
}

async function buildPlayerIndex(groupId: string): Promise<PlayerIndex> {
  const index: PlayerIndex = { byKey: new Map(), created: 0, updated: 0 };
  const existing = await prisma.player.findMany({ where: { groupId } });

  for (const player of existing) {
    registerPlayer(index, player, player.nickname ? [player.nickname] : []);
  }

  return index;
}

function legacyUpdateData(stats: ImportLegacyStats | undefined): Record<string, number> {
  const data: Record<string, number> = {};
  if (!stats) {
    return data;
  }

  for (const { field, column } of LEGACY_FIELDS) {
    const value = stats[field];
    if (value !== undefined) {
      data[column] = value;
    }
  }
  return data;
}

async function upsertPlayer(groupId: string, data: ImportPlayer, index: PlayerIndex): Promise<void> {
  const key = normalizeKey(data.name);
  const fullName = data.fullName && normalizeKey(data.fullName) !== key ? data.fullName : null;
  const existing = index.byKey.get(key);
  const existingRow = existing ? await prisma.player.findUnique({ where: { id: existing.id } }) : null;

  const fields = {
    name: data.name,
    nickname: fullName ?? existingRow?.nickname ?? null,
    email: data.email ?? existingRow?.email ?? null,
    avatarUrl: data.avatarUrl ?? existingRow?.avatarUrl ?? null,
    position: data.position ?? existingRow?.position ?? 'MEI',
    type: data.type ?? existingRow?.type ?? 'AVULSO',
    // Nunca rebaixa ADMIN existente; is_master vira ADMIN na criação/atualização.
    role: data.role === 'ADMIN' ? 'ADMIN' : (existingRow?.role ?? 'PLAYER'),
    level: data.level ?? existingRow?.level ?? 3,
    ...legacyUpdateData(data.stats),
  };

  if (!existingRow && !data.position) {
    console.warn(`[aviso] ${data.name}: sem posição no arquivo, usando MEI (padrão)`);
  }

  let row: Player;
  try {
    row = existingRow
      ? await prisma.player.update({ where: { id: existingRow.id }, data: fields })
      : await prisma.player.create({ data: { groupId, ...fields } });
    if (existingRow) {
      index.updated += 1;
    } else {
      index.created += 1;
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      throw new Error(`Nome já vinculado a outro jogador no grupo: ${data.name}`);
    }
    throw error;
  }

  registerPlayer(index, row, fullName ? [fullName] : []);
}

async function importPlayers(groupId: string, players: ImportPlayer[]): Promise<PlayerIndex> {
  const index = await buildPlayerIndex(groupId);

  for (const player of players) {
    await upsertPlayer(groupId, player, index);
  }

  return index;
}

function resolvePlayer(index: PlayerIndex, name: string, context: string): IndexedPlayer {
  const player = index.byKey.get(normalizeKey(name));
  if (!player) {
    throw new Error(`${context}: jogador não encontrado para o nome "${name}"`);
  }
  return player;
}

function warnScoring(match: ImportMatch) {
  if (match.status === 'OPEN' || match.players.length === 0) {
    return;
  }

  const goals = (team: 'PRIMARY' | 'SECONDARY') =>
    match.players.filter((player) => player.team === team).reduce((sum, player) => sum + player.goals, 0);

  if (goals('PRIMARY') !== match.primaryScore) {
    console.warn(
      `[aviso] ${match.date}: soma de gols PRIMARY (${goals('PRIMARY')}) difere do placar (${match.primaryScore})`,
    );
  }
  if (goals('SECONDARY') !== match.secondaryScore) {
    console.warn(
      `[aviso] ${match.date}: soma de gols SECONDARY (${goals('SECONDARY')}) difere do placar (${match.secondaryScore})`,
    );
  }
}

async function importMatch(seasonId: string, match: ImportMatch, index: PlayerIndex): Promise<ImportResult> {
  warnScoring(match);

  const date = new Date(match.date);
  const finished = match.status !== 'OPEN';
  const mvpPlayerId = match.mvpName ? resolvePlayer(index, match.mvpName, 'MVP').id : null;
  const antiMvpPlayerId = match.antiMvpName ? resolvePlayer(index, match.antiMvpName, 'Anti-MVP').id : null;

  const existing = await prisma.match.findFirst({ where: { seasonId, date } });
  const data = {
    date,
    location: match.location,
    status: finished ? 'FINISHED' : 'OPEN',
    whiteScore: finished ? (match.primaryScore ?? 0) : null,
    blackScore: finished ? (match.secondaryScore ?? 0) : null,
    chronicle: match.chronicle ?? null,
    mvpPlayerId,
    antiMvpPlayerId,
  };

  const row = existing
    ? await prisma.match.update({ where: { id: existing.id }, data })
    : await prisma.match.create({ data: { ...data, seasonId } });

  // Children recriados por completo → reimportar não duplica escalação/votos.
  await prisma.matchPlayer.deleteMany({ where: { matchId: row.id } });
  await prisma.matchVote.deleteMany({ where: { matchId: row.id } });

  if (match.players.length > 0) {
    await prisma.matchPlayer.createMany({
      data: match.players.map((entry) => {
        const player = resolvePlayer(index, entry.name, 'Escalação');
        return {
          matchId: row.id,
          playerId: player.id,
          team: entry.team,
          isGoalkeeper: entry.isGoalkeeper ?? player.position === 'GOL',
          goals: entry.goals,
          assists: entry.assists,
          goalsConcededAsGk: entry.goalsConcededAsGk,
        };
      }),
    });
  }

  if (match.votes.length > 0) {
    await prisma.matchVote.createMany({
      data: match.votes.map((vote) => ({
        matchId: row.id,
        voterPlayerId: resolvePlayer(index, vote.voterName, 'Voto').id,
        mvpTargetId: vote.mvpName ? resolvePlayer(index, vote.mvpName, 'Voto MVP').id : null,
        antiMvpTargetId: vote.antiMvpName ? resolvePlayer(index, vote.antiMvpName, 'Voto anti-MVP').id : null,
      })),
    });
  }

  return existing ? { created: 0, updated: 1 } : { created: 1, updated: 0 };
}

async function importMatches(seasonId: string, matches: ImportMatch[], index: PlayerIndex): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0 };

  for (const match of matches) {
    const outcome = await importMatch(seasonId, match, index);
    result.created += outcome.created;
    result.updated += outcome.updated;
  }

  return result;
}

// Badges = configuração estrutural: só cria as que faltam, nunca sobrescreve thresholds.
async function ensureBadges(groupId: string, badges: ImportBadge[]): Promise<number> {
  const definitions = badges.length > 0 ? badges : DEFAULT_BADGES;
  let created = 0;

  for (const [position, badge] of definitions.entries()) {
    const existing = await prisma.badgeDefinition.findUnique({
      where: { groupId_name: { groupId, name: badge.name } },
    });

    if (existing) {
      continue;
    }

    await prisma.badgeDefinition.create({
      data: {
        groupId,
        name: badge.name,
        scope: badge.scope,
        description: badge.description ?? null,
        ruleType: badge.ruleType,
        ruleThreshold: badge.tiers[0]?.thresholdValue ?? 0,
        sortOrder: position,
        tiers: { create: badge.tiers },
      },
    });
    created += 1;
  }

  return created;
}

// --clean: remove dados de teste, preservando config estrutural
// (Group, Season, BadgeDefinition, BadgeTier).
async function cleanTestData(seasonId: string, groupId: string, keepNames: string[]) {
  const matches = await prisma.match.deleteMany({ where: { seasonId } });
  const players = await prisma.player.deleteMany({
    where: { groupId, email: null, matchPlayers: { none: {} }, name: { notIn: keepNames } },
  });

  console.log(
    `[clean] ${matches.count} partida(s) removida(s), ${players.count} jogador(es) genérico(s) sem email removido(s).`,
  );
}

// Goleiro derivado da posição: sincroniza isGoalkeeper da temporada importada.
async function syncGoalkeeperFlags(seasonId: string): Promise<number> {
  const rows = await prisma.matchPlayer.findMany({
    where: { match: { seasonId } },
    include: { player: true },
  });

  let fixed = 0;
  for (const row of rows) {
    const expected = row.player.position === 'GOL';
    if (row.isGoalkeeper !== expected) {
      await prisma.matchPlayer.update({ where: { id: row.id }, data: { isGoalkeeper: expected } });
      fixed += 1;
    }
  }
  return fixed;
}

async function printVerification(seasonId: string, groupId: string) {
  const [matches, players] = await Promise.all([
    prisma.match.findMany({
      where: { seasonId, status: 'FINISHED' },
      include: { players: true },
      orderBy: { date: 'desc' },
    }),
    prisma.player.findMany({ where: { groupId } }),
  ]);

  // Espelho exato de ranking.service: legado + ao vivo, ordem V → J → G → A → nome.
  const tallies = new Map(
    players.map((player) => [
      player.id,
      {
        name: player.name,
        J: player.legacyMatches,
        V: player.legacyWins,
        E: player.legacyDraws,
        D: player.legacyLosses,
        G: player.legacyGoals,
        A: player.legacyAssists,
      },
    ]),
  );
  const goalkeepers = new Map<string, { name: string; matches: number; conceded: number }>();

  // Saldo legado (app anterior) entra na verificação junto com o ao vivo.
  for (const player of players) {
    if (player.legacyGkMatches > 0 || player.legacyGkConceded > 0) {
      goalkeepers.set(player.id, {
        name: player.name,
        matches: player.legacyGkMatches,
        conceded: player.legacyGkConceded,
      });
    }
  }

  for (const match of matches) {
    if (match.whiteScore === null || match.blackScore === null) {
      continue;
    }

    for (const entry of match.players) {
      const tally = tallies.get(entry.playerId);
      if (tally) {
        tally.J += 1;
        tally.G += entry.goals;
        tally.A += entry.assists;
        if (entry.team === 'PRIMARY') {
          if (match.whiteScore > match.blackScore) tally.V += 1;
          else if (match.whiteScore === match.blackScore) tally.E += 1;
          else tally.D += 1;
        } else if (match.blackScore > match.whiteScore) tally.V += 1;
        else if (match.whiteScore === match.blackScore) tally.E += 1;
        else tally.D += 1;
      }

      if (entry.isGoalkeeper) {
        const keeper = goalkeepers.get(entry.playerId) ?? {
          name: tally?.name ?? entry.playerId,
          matches: 0,
          conceded: 0,
        };
        keeper.matches += 1;
        keeper.conceded += entry.goalsConcededAsGk;
        goalkeepers.set(entry.playerId, keeper);
      }
    }
  }

  const ranking = [...tallies.values()]
    .filter((tally) => tally.J > 0)
    .sort((a, b) => b.V - a.V || a.J - b.J || b.G - a.G || b.A - a.A || a.name.localeCompare(b.name, 'pt-BR'));

  console.log('\n[verificação] Ranking da temporada (legado + ao vivo, recalculado a cada leitura):');
  console.table(ranking.map((tally, position) => ({ pos: position + 1, ...tally })));

  console.log('[verificação] Saldo de gols sofridos por goleiro (legado + ao vivo):');
  console.table([...goalkeepers.values()].sort((a, b) => a.conceded - b.conceded));

  const badges = await prisma.badgeDefinition.count();
  console.log(`[verificação] ${badges} badge(s) configurada(s) (tiers preservados/derivados na leitura).`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const input = loadImportFile(options);

  console.log(
    `[import] ${input.players.length} jogador(es), ${input.matches.length} partida(s), ` +
      `${input.badges.length} badge(s) em "${options.file}"${options.dryRun ? ' (dry-run)' : ''}`,
  );

  const group = await ensureGroup(input.group);
  const season = await ensureSeason(group.id, input.season);

  if (options.dryRun) {
    const existingPlayers = await prisma.player.count({ where: { groupId: group.id } });
    const existingMatches = await prisma.match.count({ where: { seasonId: season.id } });
    console.log(
      `[dry-run] grupo=${group.name} temporada=${season.name} | ` +
        `no banco: ${existingPlayers} jogador(es), ${existingMatches} partida(s). Nada alterado.`,
    );
    return;
  }

  if (options.clean) {
    await cleanTestData(
      season.id,
      group.id,
      input.players.map((player) => player.name),
    );
  }

  const index = await importPlayers(group.id, input.players);
  const badgeCount = await ensureBadges(group.id, input.badges);
  const matchResult = await importMatches(season.id, input.matches, index);
  const fixedKeepers = await syncGoalkeeperFlags(season.id);

  console.log(
    `[import] jogadores: ${index.created} criado(s), ${index.updated} atualizado(s) | ` +
      `partidas: ${matchResult.created} criada(s), ${matchResult.updated} atualizada(s) | ` +
      `badges: ${badgeCount} criada(s) | goleiros corrigidos: ${fixedKeepers}`,
  );

  await printVerification(season.id, group.id);
}

main()
  .catch((error: unknown) => {
    console.error('[import] falhou', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
