import { Router } from 'express';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { badRequest, idParam, notFound, parse } from '../lib/http';
import { limiter } from '../middleware/rateLimit';
import { productInclude, refreshRating } from '../services/product';
import { getSettings } from '../services/settings';
import { evaluateCoupon } from '../services/coupon';

export const catalog = Router();

catalog.get('/settings', async (_req, res) => {
  res.json(await getSettings());
});

catalog.get('/categories', async (_req, res) => {
  const cats = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: { where: { active: true } } } } },
  });
  res.json(cats.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })));
});

const listQuery = z.object({
  category: z.string().max(80).optional(),
  q: z.string().max(80).optional(),
  skin: z.string().max(40).optional(),
  sort: z.enum(['featured', 'newest', 'price_asc', 'price_desc', 'rating', 'name']).optional().catch(undefined),
  featured: z.string().optional(),
  bestseller: z.string().optional(),
  sale: z.string().optional(),
  min: z.coerce.number().min(0).optional().catch(undefined),
  max: z.coerce.number().min(0).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
});

catalog.get('/products', async (req, res) => {
  const q = parse(listQuery, req.query);
  const and: Prisma.ProductWhereInput[] = [{ active: true }];
  if (q.category) and.push({ category: { slug: q.category } });
  if (q.q) and.push({ OR: ['name', 'shortDescription', 'skinType'].map((f) => ({ [f]: { contains: q.q, mode: 'insensitive' } })) });
  if (q.skin) and.push({ skinType: { contains: q.skin, mode: 'insensitive' } });
  if (q.featured) and.push({ featured: true });
  if (q.bestseller) and.push({ bestseller: true });
  if (q.sale) and.push({ salePrice: { not: null } });
  if (q.min !== undefined || q.max !== undefined) {
    const range = { ...(q.min !== undefined && { gte: q.min }), ...(q.max !== undefined && { lte: q.max }) };
    and.push({ OR: [{ salePrice: { not: null, ...range } }, { salePrice: null, price: range }] });
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = {
    newest: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
    rating: [{ ratingAvg: 'desc' as const }, { reviewCount: 'desc' as const }],
    name: [{ name: 'asc' as const }],
  }[q.sort as string] ?? [{ featured: 'desc' }, { bestseller: 'desc' }, { id: 'asc' }];

  let products = await prisma.product.findMany({ where: { AND: and }, include: productInclude, orderBy, take: 200 });
  // effective price sort (sale price if present)
  if (q.sort === 'price_asc' || q.sort === 'price_desc') {
    const dir = q.sort === 'price_asc' ? 1 : -1;
    products = products.sort((a, b) => dir * ((a.salePrice ?? a.price) - (b.salePrice ?? b.price)));
  }
  res.json(products.slice(0, q.limit ?? 100));
});

catalog.get('/products/:slug', async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: String(req.params.slug), active: true },
    include: {
      ...productInclude,
      reviews: { where: { approved: true }, orderBy: { id: 'desc' }, select: { id: true, name: true, rating: true, comment: true, createdAt: true } },
    },
  });
  if (!product) throw notFound('Product not found');
  const related = await prisma.product.findMany({
    where: { active: true, id: { not: product.id }, categoryId: product.categoryId ?? undefined },
    include: productInclude, take: 4, orderBy: { bestseller: 'desc' },
  });
  if (related.length < 4) {
    related.push(...(await prisma.product.findMany({
      where: { active: true, id: { notIn: [product.id, ...related.map((r) => r.id)] } },
      include: productInclude, take: 4 - related.length, orderBy: { bestseller: 'desc' },
    })));
  }
  res.json({ ...product, related });
});

const reviewBody = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(60),
  rating: z.coerce.number().int().min(1, 'Please choose a rating from 1 to 5.').max(5, 'Please choose a rating from 1 to 5.'),
  comment: z.string().trim().max(1000).optional(),
});

catalog.post('/products/:id/reviews', limiter(10, 60), async (req, res) => {
  const id = idParam(req.params.id);
  const body = parse(reviewBody, { ...req.body, name: req.body?.name || req.user?.name });
  const product = await prisma.product.findFirst({ where: { id, active: true }, select: { id: true } });
  if (!product) throw notFound('Product not found');
  await prisma.review.create({ data: { productId: id, userId: req.user?.id, name: body.name, rating: body.rating, comment: body.comment || null } });
  await refreshRating(id);
  res.status(201).json({ ok: true });
});

catalog.post('/coupons/validate', limiter(30, 10), async (req, res) => {
  const { code, subtotal } = parse(z.object({ code: z.string().trim().min(1, 'Enter a coupon code.').max(40), subtotal: z.coerce.number().min(0) }), req.body);
  const r = await evaluateCoupon(code, subtotal);
  if (!r.ok) throw badRequest(r.error);
  res.json({ code: r.coupon.code, discount: r.discount });
});

const optionalEmail = z.string().trim().max(120).email('Please enter a valid email address.').optional().or(z.literal(''));

catalog.post('/contact', limiter(5, 60), async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(1, 'Please enter your name.').max(100),
    email: optionalEmail,
    phone: z.string().trim().max(20).optional(),
    subject: z.string().trim().max(150).optional(),
    message: z.string().trim().min(1, 'Please write a message.').max(3000),
  }), req.body);
  await prisma.message.create({ data: { ...b, email: b.email || null } });
  res.status(201).json({ ok: true });
});

catalog.post('/subscribe', limiter(10, 60), async (req, res) => {
  const { email } = parse(z.object({ email: z.string().trim().toLowerCase().email('Please enter a valid email address.') }), req.body);
  await prisma.subscriber.upsert({ where: { email }, update: {}, create: { email } });
  res.status(201).json({ ok: true });
});
