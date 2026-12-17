import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// MVPs históricos (imagens do usuário): matchId → nome do MVP.
const MVPS: Array<{ matchId: string; mvp: string }> = [
  { matchId: 'cmxjg4tls0001n2n42bcvg8sp', mvp: 'Castilho' }, // 04/12 Planet 4x4
  { matchId: 'cmxjg4uho0003n2n4hew0h5hd', mvp: 'Prisco' }, // 25/11 Centro Gaúcho 3x1
  { matchId: 'cmxjg4v4k0005n2n4pk6yiwfd', mvp: 'Pedro' }, // 20/11 Planet 5x3
  { matchId: 'cmxjg4vmt0007n2n42hdyqvdg', mvp: 'Igor' }, // 06/11 Soccer City 7x8
  { matchId: 'cmxjg4w520009n2n4abcnro3r', mvp: 'Lipmalvadinh' }, // 30/10 Plannet 2x5
  { matchId: 'cmxjg4wn7000bn2n4vv9fcwl8', mvp: 'Antonio' }, // 23/10 Plannet 1x8
  { matchId: 'cmxjg4x5b000dn2n4jo9osh45', mvp: 'Antonio' }, // 16/10 Plannet 3x2
  { matchId: 'cmxjg4xni000fn2n4kc6sod7j', mvp: 'Gordo' }, // 09/10 Soccer City 1x4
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

    // Encerra a janela (mostra badge ENCERRADA) e grava o MVP consolidado.
    await prisma.match.update({
      where: { id: entry.matchId },
      data: { mvpPlayerId: playerId, status: 'CLOSED' },
    });
    console.log(`${entry.matchId} -> MVP ${entry.mvp} + CLOSED`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
