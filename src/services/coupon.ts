import type { Coupon, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

type Result = { ok: true; coupon: Coupon; discount: number } | { ok: false; error: string };

export async function evaluateCoupon(code: string, subtotal: number, db: Prisma.TransactionClient = prisma): Promise<Result> {
  const coupon = await db.coupon.findFirst({ where: { code: { equals: code.trim(), mode: 'insensitive' }, active: true } });
  if (!coupon) return { ok: false, error: 'Invalid coupon code.' };
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return { ok: false, error: 'This coupon has expired.' };
  if (subtotal < coupon.minOrder) return { ok: false, error: `Minimum order ৳${coupon.minOrder} required for this coupon.` };
  const discount = coupon.type === 'PERCENT' ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
  return { ok: true, coupon, discount };
}
