import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { BD_PHONE_RE, normPhone, notFound, parse } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import { limiter } from '../middleware/rateLimit';
import { createOrder } from '../services/order';

export const orders = Router();

const orderBody = z.object({
  customerName: z.string().trim().min(1, 'Please enter your full name.').max(100),
  phone: z.string().trim().transform(normPhone).refine((p) => BD_PHONE_RE.test(p), 'Please enter a valid Bangladeshi mobile number (e.g. 01712345678).'),
  email: z.string().trim().max(120).email('Please enter a valid email address.').optional().or(z.literal('')),
  address: z.string().trim().min(1, 'Please enter your delivery address.').max(400),
  city: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(500).optional(),
  zone: z.enum(['INSIDE_DHAKA', 'OUTSIDE_DHAKA'], 'Please select a delivery area.'),
  paymentMethod: z.enum(['COD', 'BKASH'], 'Please select a payment method.'),
  transactionId: z.string().trim().max(40).optional(),
  coupon: z.string().trim().max(40).optional(),
  items: z.array(z.object({ productId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(99) })).min(1, 'Your cart is empty.').max(50),
}).refine((b) => b.paymentMethod === 'COD' || !!b.transactionId, { message: 'Please enter your bKash transaction ID.' });

orders.post('/', limiter(20, 60), async (req, res) => {
  const body = parse(orderBody, req.body);
  const order = await createOrder({ ...body, email: body.email || undefined }, req.user?.id);
  res.status(201).json(order);
});

orders.get('/track', limiter(30, 10), async (req, res) => {
  const { order, phone } = parse(z.object({ order: z.string().trim().toUpperCase().min(1, 'Enter your order number.'), phone: z.string().trim().transform(normPhone) }), req.query);
  const found = await prisma.order.findFirst({
    where: { orderNumber: order, phone },
    include: { items: { select: { name: true, image: true, price: true, quantity: true } } },
    omit: { userId: true },
  });
  if (!found) throw notFound('No order found with that order number and phone.');
  res.json(found);
});

orders.get('/mine', requireAuth, async (req, res) => {
  res.json(await prisma.order.findMany({
    where: { userId: req.user!.id },
    orderBy: { id: 'desc' },
    include: { items: { select: { name: true, image: true, price: true, quantity: true } } },
  }));
});
