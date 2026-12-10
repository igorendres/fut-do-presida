import 'dotenv/config';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

const port = Number(process.env.PORT ?? 3333);

const server = createApp().listen(port, () => {
  console.log(`[api] rodando em http://localhost:${port}`);
});

async function shutdown(signal: string) {
  console.log(`[api] ${signal} recebido, encerrando...`);
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
