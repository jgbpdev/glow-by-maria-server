import express from 'express';
import { createApp } from './create-app';
import { config } from './config';
import { prisma } from './lib/prisma';

const app: express.Express = createApp();

// On Vercel the exported app is invoked as a serverless function;
// locally (or on a regular Node host) we start an HTTP server.
if (!process.env.VERCEL) {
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
}

export default app;
