import crypto from 'crypto';
import type { DeliveryZone, PaymentMethod } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { badRequest } from '../lib/http';
import { evaluateCoupon } from './coupon';
import { shippingFor } from './settings';

export type NewOrderInput = {
  customerName: string; phone: string; email?: string; address: string; city?: string; notes?: string;
  zone: DeliveryZone; paymentMethod: PaymentMethod; transactionId?: string; coupon?: string;
  items: { productId: number; quantity: number }[];
};

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `GBM${ymd}${crypto.randomInt(1000, 10000)}`;
}

/**
 * Creates an order atomically: prices come from the DB (never the client),
 * stock is decremented with a conditional update so it can never go negative.
 */
export async function createOrder(input: NewOrderInput, userId?: number) {
  // merge duplicate lines
  const wanted = new Map<number, number>();
  for (const it of input.items) wanted.set(it.productId, Math.min((wanted.get(it.productId) || 0) + it.quantity, 99));
  if (!wanted.size) throw badRequest('Your cart is empty.');

  return prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({ where: { id: { in: [...wanted.keys()] }, active: true } });
    if (products.length !== wanted.size) throw badRequest('One of the products in your cart is no longer available.');

    let subtotal = 0;
    const lines = products.map((p) => {
      const quantity = wanted.get(p.id)!;
      if (p.stock < quantity) throw badRequest(`Sorry, only ${p.stock} left of "${p.name}".`);
      const price = p.salePrice ?? p.price;
      subtotal += price * quantity;
      return { productId: p.id, name: p.name, image: p.image, price, quantity };
    });

    for (const l of lines) {
      const r = await tx.product.updateMany({ where: { id: l.productId, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } });
      if (r.count === 0) throw badRequest(`"${l.name}" just went out of stock. Please update your cart.`);
    }

    let discount = 0;
    let couponCode: string | null = null;
    if (input.coupon) {
      const c = await evaluateCoupon(input.coupon, subtotal, tx);
      if (c.ok) { discount = c.discount; couponCode = c.coupon.code; }
    }
    const shipping = await shippingFor(input.zone, subtotal - discount);

    let number = orderNumber();
    while (await tx.order.findUnique({ where: { orderNumber: number }, select: { id: true } })) number = orderNumber();

    return tx.order.create({
      data: {
        orderNumber: number, userId, customerName: input.customerName, phone: input.phone, email: input.email || null,
        address: input.address, city: input.city || null, zone: input.zone, notes: input.notes || null,
        paymentMethod: input.paymentMethod, transactionId: input.transactionId || null,
        subtotal, discount, shipping, total: subtotal - discount + shipping, couponCode,
        items: { create: lines },
      },
      select: { orderNumber: true, total: true },
    });
  });
}

/** Restock when cancelling, take stock again when un-cancelling. */
export async function changeOrderStatus(id: number, status?: string, paymentStatus?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    const next = (status ?? order.status) as typeof order.status;
    if (next !== order.status && (next === 'CANCELLED' || order.status === 'CANCELLED')) {
      const dir = next === 'CANCELLED' ? 1 : -1;
      for (const it of order.items) {
        if (it.productId) await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: dir * it.quantity } } });
      }
    }
    return tx.order.update({
      where: { id },
      data: { status: next, paymentStatus: (paymentStatus ?? order.paymentStatus) as typeof order.paymentStatus },
    });
  });
}
