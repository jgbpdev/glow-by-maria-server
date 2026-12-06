import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { slugify } from '../lib/http';

export const productInclude = { category: { select: { id: true, name: true, slug: true } } } satisfies Prisma.ProductInclude;

/** Keeps the denormalised rating average + count on the product in sync. */
export async function refreshRating(productId: number) {
  const agg = await prisma.review.aggregate({ where: { productId, approved: true }, _avg: { rating: true }, _count: true });
  await prisma.product.update({
    where: { id: productId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
  });
}

export async function uniqueSlug(name: string, excludeId = 0) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; await prisma.product.findFirst({ where: { slug, NOT: { id: excludeId } }, select: { id: true } }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}
