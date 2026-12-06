import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../lib/jwt';
import { config } from '../config';

export type AuthUser = { id: number; name: string; email: string; phone: string | null; role: Role };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { user?: AuthUser | null }
  }
}

/** Reads the JWT from the httpOnly cookie or an `Authorization: Bearer` header. */
export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : req.cookies?.[config.cookieName];
  const payload = token ? verifyToken(token) : null;
  req.user = payload
    ? await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, email: true, phone: true, role: true } })
    : null;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please log in first.' });
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required.' });
  next();
}
