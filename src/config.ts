import 'dotenv/config';
import path from 'path';

const isProd = process.env.NODE_ENV === 'production';
if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('change-me'))) {
  throw new Error('JWT_SECRET must be set to a long random value in production.');
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '14d') as `${number}d`,
  frontendOrigins: (process.env.FRONTEND_ORIGIN || 'http://localhost:3000')
    .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  uploadsDir: path.join(__dirname, '..', 'uploads'),
  cookieName: 'gbm_token',
};
