import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import { config } from './config';
import { attachUser } from './middleware/auth';
import { errorHandler } from './middleware/error';
import { catalog } from './routes/catalog';
import { auth } from './routes/auth';
import { orders } from './routes/orders';
import { admin } from './routes/admin';

export function createApp() {
  const app = express();
  if (!process.env.VERCEL) fs.mkdirSync(config.uploadsDir, { recursive: true }); // read-only filesystem on Vercel

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: config.frontendOrigins, credentials: true }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());
  app.use(attachUser);

  app.get('/', (_req, res) => res.json({ name: 'Glow by Maria API', status: 'ok' }));
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/uploads', express.static(config.uploadsDir, { maxAge: '7d', fallthrough: false }));

  app.use('/api', catalog);
  app.use('/api/auth', auth);
  app.use('/api/orders', orders);
  app.use('/api/admin', admin);
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Not found' }); });

  app.use(errorHandler);
  return app;
}
