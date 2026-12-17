import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const matches = await prisma.match.findMany({
    orderBy: { date: 'desc' },
    include: { mvpPlayer: { select: { name: true } }, antiMvpPlayer: { select: { name: true } } },
  });
  console.log('== MATCHES ==');
  for (const m of matches) {
    console.log(
      `${m.id} | ${m.date.toISOString()} | ${m.location} | ${m.whiteScore}x${m.blackScore} | ${m.status} | MVP=${m.mvpPlayer?.name ?? '-'} | anti=${m.antiMvpPlayer?.name ?? '-'}`,
    );
  }

  const players = await prisma.player.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } });
  console.log('== PLAYERS ==');
  for (const p of players) {
    console.log(`${p.id} | ${p.name}`);
  }
}

main().finally(() => prisma.$disconnect());
