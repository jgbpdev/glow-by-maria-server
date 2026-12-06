/**
 * Seeds settings, the admin account, categories, products, reviews and coupons.
 *   npm run db:seed            → only fills an empty catalog (safe to re-run)
 *   npm run db:reset-catalog   → wipes & re-creates categories/products/reviews (keeps orders & users)
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { categories, products, reviews, defaultSettings, productSvg } from './seed-data';

const prisma = new PrismaClient();
const IMG_DIR = path.join(__dirname, '..', 'public', 'uploads', 'products');
const slugify = (s: string) => s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  const force = process.argv.includes('--force');
  fs.mkdirSync(IMG_DIR, { recursive: true });

  // settings – only add missing keys
  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  // admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@ladyglamourbd.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'GlowAdmin@2026';
  if (!(await prisma.user.findFirst({ where: { role: 'ADMIN' } }))) {
    await prisma.user.create({
      data: { name: 'Maria (Admin)', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12), role: 'ADMIN' },
    });
    console.log(`✔ Admin created: ${adminEmail} / ${adminPassword}  (change it after first login)`);
  }

  // coupons
  await prisma.coupon.upsert({ where: { code: 'GLOW10' }, update: {}, create: { code: 'GLOW10', type: 'PERCENT', value: 10, minOrder: 1000 } });
  await prisma.coupon.upsert({ where: { code: 'WELCOME100' }, update: {}, create: { code: 'WELCOME100', type: 'FIXED', value: 100, minOrder: 1500 } });

  if ((await prisma.product.count()) > 0 && !force) {
    console.log('✔ Catalog already seeded (use npm run db:reset-catalog to re-create).');
    return;
  }

  await prisma.$transaction(async (tx) => {
    if (force) {
      await tx.review.deleteMany();
      await tx.product.deleteMany();
      await tx.category.deleteMany();
    }
    const catIds: Record<string, number> = {};
    for (const [i, [name, slug, description]] of categories.entries()) {
      const c = await tx.category.create({ data: { name, slug, description, sortOrder: i } });
      catIds[slug] = c.id;
    }
    for (const p of products) {
      const slug = slugify(p.name);
      fs.writeFileSync(path.join(IMG_DIR, `${slug}.svg`), productSvg(p));
      await tx.product.create({
        data: {
          name: p.name, slug, categoryId: catIds[p.cat], price: p.price, salePrice: p.sale, stock: p.stock,
          size: p.size, skinType: p.skin, shortDescription: p.short, description: p.desc, ingredients: p.ingr,
          howToUse: p.how, image: `/uploads/products/${slug}.svg`, featured: !!p.featured, bestseller: !!p.best,
        },
      });
    }
    for (const [slug, name, rating, comment] of reviews) {
      const prod = await tx.product.findUnique({ where: { slug } });
      if (prod) await tx.review.create({ data: { productId: prod.id, name, rating, comment } });
    }
    // denormalised rating stats
    const stats = await tx.review.groupBy({ by: ['productId'], _avg: { rating: true }, _count: true });
    for (const s of stats) {
      await tx.product.update({ where: { id: s.productId }, data: { ratingAvg: Math.round((s._avg.rating ?? 0) * 10) / 10, reviewCount: s._count } });
    }
  });
  console.log(`✔ Seeded ${categories.length} categories and ${products.length} products.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
