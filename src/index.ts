import { createApp } from './app';
import { config } from './config';
import { prisma } from './lib/prisma';

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`\n  ✨ Glow by Maria API → http://localhost:${config.port}\n`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
