import { Router } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';
import multer from 'multer';
import { put } from '@vercel/blob';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { badRequest, idParam, parse, slugify } from '../../lib/http';
import { requireAdmin } from '../../middleware/auth';
import { productInclude, refreshRating, uniqueSlug } from '../../services/product';
import { changeOrderStatus } from '../../services/order';
import { PUBLIC_SETTING_KEYS, getSettings } from '../../services/settings';
import { config } from '../../config';

export const admin = Router();
admin.use(requireAdmin);

// ---------- dashboard ----------
admin.get('/stats', async (_req, res) => {
  const since = new Date(Date.now() - 13 * 864e5);
  since.setHours(0, 0, 0, 0);
  const [orders, revenue, pending, products, customers, unread, subscribers, lowStock, recent, lastOrders] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ where: { status: { not: 'CANCELLED' } }, _sum: { total: true } }),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.product.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.message.count({ where: { isRead: false } }),
    prisma.subscriber.count(),
    prisma.product.findMany({ where: { stock: { lte: 5 } }, select: { id: true, name: true, stock: true }, orderBy: { stock: 'asc' }, take: 10 }),
    prisma.order.findMany({ orderBy: { id: 'desc' }, take: 8, select: { id: true, orderNumber: true, customerName: true, total: true, status: true, createdAt: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: since }, status: { not: 'CANCELLED' } }, select: { createdAt: true, total: true } }),
  ]);
  const daily: { day: string; orders: number; revenue: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since.getTime() + i * 864e5);
    daily.push({ day: d.toISOString().slice(0, 10), orders: 0, revenue: 0 });
  }
  for (const o of lastOrders) {
    const row = daily.find((r) => r.day === o.createdAt.toISOString().slice(0, 10));
    if (row) { row.orders++; row.revenue += o.total; }
  }
  res.json({ orders, revenue: revenue._sum.total ?? 0, pending, products, customers, unread, subscribers, lowStock, recent, daily });
});

// ---------- products ----------
const productBody = z.object({
  name: z.string().trim().min(1, 'Product name is required.').max(150),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  price: z.coerce.number().int('Price must be a whole number.').min(0, 'Enter a valid price.'),
  salePrice: z.union([z.literal(''), z.null(), z.coerce.number().int().min(0)]).optional().transform((v) => (v === '' || v == null ? null : v)),
  stock: z.coerce.number().int().min(0).default(0),
  size: z.string().trim().max(40).optional(),
  skinType: z.string().trim().max(150).optional(),
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  ingredients: z.string().trim().max(3000).optional(),
  howToUse: z.string().trim().max(2000).optional(),
  image: z.string().trim().max(300).optional(),
  featured: z.boolean().default(false),
  bestseller: z.boolean().default(false),
  active: z.boolean().default(true),
}).refine((p) => p.salePrice == null || p.salePrice < p.price, { message: 'Sale price must be lower than the regular price.' });

admin.get('/products', async (_req, res) => {
  res.json(await prisma.product.findMany({ include: productInclude, orderBy: { id: 'desc' } }));
});

admin.post('/products', async (req, res) => {
  const p = parse(productBody, req.body);
  const created = await prisma.product.create({ data: { ...p, categoryId: p.categoryId ?? null, slug: await uniqueSlug(p.name) } });
  res.status(201).json(created);
});

admin.put('/products/:id', async (req, res) => {
  const id = idParam(req.params.id);
  const p = parse(productBody, req.body);
  const existing = await prisma.product.findUniqueOrThrow({ where: { id } });
  const slug = existing.name === p.name ? existing.slug : await uniqueSlug(p.name, id);
  res.json(await prisma.product.update({ where: { id }, data: { ...p, categoryId: p.categoryId ?? null, slug } }));
});

admin.delete('/products/:id', async (req, res) => {
  await prisma.product.delete({ where: { id: idParam(req.params.id) } });
  res.json({ ok: true });
});

const MIME_EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // Vercel functions accept request bodies up to 4.5 MB
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in MIME_EXT),
});
admin.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) throw badRequest('Please upload a JPG, PNG, WEBP or GIF image (max 4MB).');
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${MIME_EXT[req.file.mimetype]}`;

  if (config.useBlob) {
    // production (Vercel): store in Vercel Blob and return its public URL
    const blob = await put(`products/${name}`, req.file.buffer, { access: 'public', contentType: req.file.mimetype });
    return res.status(201).json({ url: blob.url });
  }
  // local development: save next to the sample images
  await fs.writeFile(path.join(config.uploadsDir, name), req.file.buffer);
  res.status(201).json({ url: `/uploads/${name}` });
});

// ---------- categories ----------
const categoryBody = z.object({
  name: z.string().trim().min(1, 'Category name is required.').max(80),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().default(0),
});
admin.post('/categories', async (req, res) => {
  const b = parse(categoryBody, req.body);
  res.status(201).json(await prisma.category.create({ data: { ...b, slug: slugify(b.name) } }));
});
admin.put('/categories/:id', async (req, res) => {
  const b = parse(categoryBody, req.body);
  res.json(await prisma.category.update({ where: { id: idParam(req.params.id) }, data: b }));
});
admin.delete('/categories/:id', async (req, res) => {
  await prisma.category.delete({ where: { id: idParam(req.params.id) } });
  res.json({ ok: true });
});

// ---------- orders ----------
const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
admin.get('/orders', async (req, res) => {
  const status = ORDER_STATUSES.find((s) => s === req.query.status);
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(q && { OR: [{ orderNumber: { contains: q, mode: 'insensitive' } }, { customerName: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] }),
  };
  res.json(await prisma.order.findMany({ where, orderBy: { id: 'desc' }, take: 500, include: { _count: { select: { items: true } } } }));
});
admin.get('/orders/:id', async (req, res) => {
  res.json(await prisma.order.findUniqueOrThrow({ where: { id: idParam(req.params.id) }, include: { items: true } }));
});
admin.patch('/orders/:id', async (req, res) => {
  const b = parse(z.object({ status: z.enum(ORDER_STATUSES).optional(), paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']).optional() }), req.body);
  res.json(await changeOrderStatus(idParam(req.params.id), b.status, b.paymentStatus));
});

// ---------- messages / subscribers / customers / reviews ----------
admin.get('/messages', async (_req, res) => res.json(await prisma.message.findMany({ orderBy: { id: 'desc' } })));
admin.patch('/messages/:id', async (req, res) => {
  res.json(await prisma.message.update({ where: { id: idParam(req.params.id) }, data: { isRead: !!req.body?.isRead } }));
});
admin.delete('/messages/:id', async (req, res) => {
  await prisma.message.delete({ where: { id: idParam(req.params.id) } });
  res.json({ ok: true });
});
admin.get('/subscribers', async (_req, res) => res.json(await prisma.subscriber.findMany({ orderBy: { id: 'desc' } })));
admin.get('/customers', async (_req, res) => {
  res.json(await prisma.user.findMany({
    where: { role: 'CUSTOMER' }, orderBy: { id: 'desc' },
    select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } },
  }));
});
admin.get('/reviews', async (_req, res) => {
  res.json(await prisma.review.findMany({ orderBy: { id: 'desc' }, include: { product: { select: { name: true, slug: true } } } }));
});
admin.patch('/reviews/:id', async (req, res) => {
  const r = await prisma.review.update({ where: { id: idParam(req.params.id) }, data: { approved: !!req.body?.approved } });
  await refreshRating(r.productId);
  res.json(r);
});
admin.delete('/reviews/:id', async (req, res) => {
  const r = await prisma.review.delete({ where: { id: idParam(req.params.id) } });
  await refreshRating(r.productId);
  res.json({ ok: true });
});

// ---------- coupons ----------
admin.get('/coupons', async (_req, res) => res.json(await prisma.coupon.findMany({ orderBy: { id: 'desc' } })));
admin.post('/coupons', async (req, res) => {
  const b = parse(z.object({
    code: z.string().trim().min(1, 'Enter a coupon code.').max(40).transform((s) => s.toUpperCase().replace(/\s+/g, '')),
    type: z.enum(['PERCENT', 'FIXED']).default('PERCENT'),
    value: z.coerce.number().int().positive('Enter a valid discount value.'),
    minOrder: z.coerce.number().int().min(0).default(0),
    expiresAt: z.union([z.literal(''), z.null(), z.coerce.date()]).optional().transform((v) => (v ? v : null)),
  }).refine((c) => c.type === 'FIXED' || c.value <= 100, { message: 'Percent discount cannot exceed 100.' }), req.body);
  res.status(201).json(await prisma.coupon.create({ data: b }));
});
admin.patch('/coupons/:id', async (req, res) => {
  res.json(await prisma.coupon.update({ where: { id: idParam(req.params.id) }, data: { active: !!req.body?.active } }));
});
admin.delete('/coupons/:id', async (req, res) => {
  await prisma.coupon.delete({ where: { id: idParam(req.params.id) } });
  res.json({ ok: true });
});

// ---------- settings ----------
admin.get('/settings', async (_req, res) => res.json(await getSettings()));
admin.put('/settings', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  await prisma.$transaction(
    PUBLIC_SETTING_KEYS.filter((k) => k in body).map((key) => {
      const value = String(body[key] ?? '').trim().slice(0, 500);
      return prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }),
  );
  res.json(await getSettings());
});
