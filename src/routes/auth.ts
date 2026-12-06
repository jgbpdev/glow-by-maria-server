import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { BD_PHONE_RE, HttpError, badRequest, normPhone, parse } from '../lib/http';
import { clearAuthCookie, setAuthCookie, signToken } from '../lib/jwt';
import { requireAuth } from '../middleware/auth';
import { limiter } from '../middleware/rateLimit';

export const auth = Router();

const publicUser = (u: { id: number; name: string; email: string; phone: string | null; role: string }) =>
  ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

auth.post('/register', limiter(10, 60), async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(1, 'Please enter your name.').max(100),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(120),
    phone: z.string().trim().transform(normPhone).refine((p) => !p || BD_PHONE_RE.test(p), 'Please enter a valid Bangladeshi mobile number.').optional(),
    password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  }), req.body);
  if (await prisma.user.findUnique({ where: { email: b.email } })) throw badRequest('An account with this email already exists.');
  const user = await prisma.user.create({
    data: { name: b.name, email: b.email, phone: b.phone || null, passwordHash: await bcrypt.hash(b.password, 12) },
  });
  const token = signToken({ sub: user.id, role: user.role });
  setAuthCookie(res, token);
  res.status(201).json({ user: publicUser(user), token });
});

auth.post('/login', limiter(10, 15), async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().toLowerCase().min(1, 'Enter your email.'), password: z.string().min(1, 'Enter your password.') }), req.body);
  const user = await prisma.user.findUnique({ where: { email: b.email } });
  if (!user || !(await bcrypt.compare(b.password, user.passwordHash))) throw new HttpError(401, 'Incorrect email or password.');
  const token = signToken({ sub: user.id, role: user.role });
  setAuthCookie(res, token);
  res.json({ user: publicUser(user), token });
});

auth.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

auth.get('/me', (req, res) => {
  res.json(req.user ?? null);
});

auth.put('/password', requireAuth, async (req, res) => {
  const b = parse(z.object({ current: z.string().min(1, 'Enter your current password.'), password: z.string().min(8, 'New password must be at least 8 characters.').max(128) }), req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await bcrypt.compare(b.current, user.passwordHash))) throw badRequest('Current password is incorrect.');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(b.password, 12) } });
  res.json({ ok: true });
});
