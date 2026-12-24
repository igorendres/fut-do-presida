// Restaura banco a partir de backup local gerado por db:backup.
// Uso:
//   npm run db:restore -- --yes                    (usa o backup mais recente)
//   npm run db:restore -- --file=<caminho> --yes
// APAGA tudo que existe no banco atual antes de recriar do arquivo.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

type MatchWithChildren = Prisma.MatchGetPayload<{ include: { players: true; votes: true; presence: true } }>;
type BadgeWithTiers = Prisma.BadgeDefinitionGetPayload<{ include: { tiers: true } }>;

type BackupPayload = {
  exportedAt?: unknown;
  groups?: unknown;
  seasons?: unknown;
  players?: unknown;
  badges?: unknown;
  matches?: unknown;
};

function usage(): never {
  console.error('[restore] Uso: npm run db:restore -- --yes  (backup mais recente)');
  console.error('[restore]      ou: npm run db:restore -- --file=<caminho> --yes');
  process.exit(1);
}

function parseArgs(argv: string[]) {
  const fileArg = argv.find((arg) => arg.startsWith('--file='))?.slice('--file='.length);
  const confirmed = argv.includes('--yes');

  if (!confirmed) {
    console.error('[restore] Abortado: confirme com --yes (o banco atual será APAGADO).');
    usage();
  }

  return { fileArg };
}

function newestBackup(backupsDir: string): string {
  const files = readdirSync(backupsDir)
    .filter((name) => name.startsWith('backup-') && name.endsWith('.json'))
    .sort()
    .reverse();

  const latest = files[0];
  if (!latest) {
    console.error(`[restore] Nenhum backup em ${backupsDir}. Rode npm run db:backup.`);
    process.exit(1);
  }

  return resolve(backupsDir, latest);
}

function parsePayload(raw: string): {
  groups: Prisma.GroupCreateManyInput[];
  seasons: Prisma.SeasonCreateManyInput[];
  players: Prisma.PlayerCreateManyInput[];
  badges: BadgeWithTiers[];
  matches: MatchWithChildren[];
} {
  const data: BackupPayload = JSON.parse(raw);

  if (
    !Array.isArray(data.groups) ||
    !Array.isArray(data.seasons) ||
    !Array.isArray(data.players) ||
    !Array.isArray(data.badges) ||
    !Array.isArray(data.matches)
  ) {
    throw new Error('Arquivo de backup inválido (seções groups/seasons/players/badges/matches ausentes).');
  }

  return {
    groups: data.groups as Prisma.GroupCreateManyInput[],
    seasons: data.seasons as Prisma.SeasonCreateManyInput[],
    players: data.players as Prisma.PlayerCreateManyInput[],
    badges: data.badges as BadgeWithTiers[],
    matches: data.matches as MatchWithChildren[],
  };
}

async function main() {
  const { fileArg } = parseArgs(process.argv.slice(2));
  const backupsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../prisma/backups');
  const file = fileArg ? resolve(process.cwd(), fileArg) : newestBackup(backupsDir);

  const payload = parsePayload(readFileSync(file, 'utf8'));

  // Ordem inversa de dependência.
  await prisma.matchVote.deleteMany();
  await prisma.matchPresence.deleteMany();
  await prisma.matchPlayer.deleteMany();
  await prisma.match.deleteMany();
  await prisma.badgeTier.deleteMany();
  await prisma.badgeDefinition.deleteMany();
  await prisma.player.deleteMany();
  await prisma.season.deleteMany();
  await prisma.group.deleteMany();

  await prisma.group.createMany({ data: payload.groups });
  await prisma.season.createMany({ data: payload.seasons });
  await prisma.player.createMany({ data: payload.players });

  await prisma.badgeDefinition.createMany({
    data: payload.badges.map(({ tiers: _tiers, ...row }) => row),
  });
  await prisma.badgeTier.createMany({ data: payload.badges.flatMap((badge) => badge.tiers) });

  await prisma.match.createMany({
    data: payload.matches.map(({ players: _p, votes: _v, presence: _pr, ...row }) => row),
  });
  await prisma.matchPlayer.createMany({ data: payload.matches.flatMap((match) => match.players) });
  await prisma.matchVote.createMany({ data: payload.matches.flatMap((match) => match.votes) });
  await prisma.matchPresence.createMany({ data: payload.matches.flatMap((match) => match.presence) });

  console.log(
    `[restore] ${payload.groups.length} grupo(s), ${payload.seasons.length} temporada(s), ` +
      `${payload.players.length} jogador(es), ${payload.matches.length} partida(s), ${payload.badges.length} badge(s) restaurados de ${file}`,
  );
}

main()
  .catch((error) => {
    console.error('[restore] falhou', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
