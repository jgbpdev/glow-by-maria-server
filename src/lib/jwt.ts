import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import type { Role } from '@prisma/client';
import { config } from '../config';

export type TokenPayload = { sub: number; role: Role };

export const signToken = (payload: TokenPayload) =>
  jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as unknown as TokenPayload;
    return typeof decoded.sub === 'number' ? decoded : null;
  } catch {
    return null;
  }
}

const cookieOpts = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: config.isProd,
  path: '/',
});

export function setAuthCookie(res: Response, token: string) {
  res.cookie(config.cookieName, token, { ...cookieOpts(), maxAge: 1000 * 60 * 60 * 24 * 14 });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(config.cookieName, cookieOpts());
}
