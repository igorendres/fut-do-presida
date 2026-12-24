// Backup local completo do banco (JSON) — não depende do Supabase.
// Uso: npm run db:backup
// Gera prisma/backups/backup-<timestamp>.json com groups, seasons, players,
// matches (+lineups/votes/presence) e badges (+tiers). Restaura com db:restore.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

type MatchWithChildren = Prisma.MatchGetPayload<{ include: { players: true; votes: true; presence: true } }>;
type BadgeWithTiers = Prisma.BadgeDefinitionGetPayload<{ include: { tiers: true } }>;

type BackupPayload = {
  exportedAt: string;
  groups: Awaited<ReturnType<typeof prisma.group.findMany>>;
  seasons: Awaited<ReturnType<typeof prisma.season.findMany>>;
  players: Awaited<ReturnType<typeof prisma.player.findMany>>;
  badges: BadgeWithTiers[];
  matches: MatchWithChildren[];
};

async function main() {
  const [groups, seasons, players, badges, matches] = await Promise.all([
    prisma.group.findMany(),
    prisma.season.findMany(),
    prisma.player.findMany(),
    prisma.badgeDefinition.findMany({ include: { tiers: true } }),
    prisma.match.findMany({ include: { players: true, votes: true, presence: true } }),
  ]);

  const payload: BackupPayload = {
    exportedAt: new Date().toISOString(),
    groups,
    seasons,
    players,
    badges,
    matches,
  };

  const backupsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../prisma/backups');
  mkdirSync(backupsDir, { recursive: true });

  const stamp = payload.exportedAt.replace(/[:.]/g, '-');
  const file = resolve(backupsDir, `backup-${stamp}.json`);
  writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');

  const voteCount = matches.reduce((sum, match) => sum + match.votes.length, 0);
  const lineupCount = matches.reduce((sum, match) => sum + match.players.length, 0);

  console.log(
    `[backup] ${groups.length} grupo(s), ${seasons.length} temporada(s), ${players.length} jogador(es), ` +
      `${matches.length} partida(s) (${lineupCount} escalações, ${voteCount} votos), ${badges.length} badge(s)`,
  );
  console.log(`[backup] arquivo: ${file}`);
}

main()
  .catch((error) => {
    console.error('[backup] falhou', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
