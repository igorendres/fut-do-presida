import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// MVPs históricos (imagens do usuário): data da partida → nome do MVP.
// Lookup por data (não por id): ids de cuid são regenerados a cada reimport.
const MVPS: Array<{ date: string; mvp: string }> = [
  { date: '2026-12-04T20:00:00-03:00', mvp: 'Castilho' }, // 04/12 Planet 4x4
  { date: '2026-11-25T19:30:00-03:00', mvp: 'Prisco' }, // 25/11 Centro Gaúcho 3x1
  { date: '2026-11-20T22:00:00-03:00', mvp: 'Pedro' }, // 20/11 Planet 5x3
  { date: '2026-11-06T21:30:00-03:00', mvp: 'Igor' }, // 06/11 Soccer City 7x8
  { date: '2026-10-30T22:30:00-03:00', mvp: 'Lipmalvadinh' }, // 30/10 Plannet 2x5
  { date: '2026-10-23T22:00:00-03:00', mvp: 'Antonio' }, // 23/10 Plannet 1x8
  { date: '2026-10-16T23:00:00-03:00', mvp: 'Antonio' }, // 16/10 Plannet 3x2
  { date: '2026-10-09T20:00:00-03:00', mvp: 'Gordo' }, // 09/10 Soccer City 1x4
];

async function main() {
  const players = await prisma.player.findMany({ select: { id: true, name: true } });
  const byName = new Map(players.map((p) => [p.name.toLowerCase(), p.id]));

  for (const entry of MVPS) {
    const playerId = byName.get(entry.mvp.toLowerCase());
    if (!playerId) {
      console.error(`Jogador não encontrado: ${entry.mvp}`);
      process.exitCode = 1;
      continue;
    }

    const match = await prisma.match.findFirst({ where: { date: new Date(entry.date) } });
    if (!match) {
      console.error(`Partida não encontrada: ${entry.date}`);
      process.exitCode = 1;
      continue;
    }

    // Encerra a janela (mostra badge ENCERRADA) e grava o MVP consolidado.
    await prisma.match.update({
      where: { id: match.id },
      data: { mvpPlayerId: playerId, status: 'CLOSED' },
    });
    console.log(`${entry.date} -> MVP ${entry.mvp} + CLOSED`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
