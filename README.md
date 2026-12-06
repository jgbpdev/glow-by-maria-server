# Glow by Maria – Server (REST API)

Backend for **Glow by Maria – Skin Care Products** (ladyglamourbd.com), a Bangladeshi skin care e-commerce store.
The storefront and admin panel live in the separate client repo: **glow-by-maria-client** (Next.js).

**Stack:** Node.js · Express 5 · TypeScript · Prisma ORM · PostgreSQL · JWT auth · Zod validation

## Features

- Product catalog with categories, search, filters (skin type, price, sale, bestseller) and sorting
- Product reviews with denormalised rating averages
- Orders with server-side pricing, atomic stock decrement (no overselling), coupons,
  Inside / Outside Dhaka delivery charges and free-delivery threshold
- Payment methods: Cash on Delivery and bKash (transaction ID)
- Order tracking by order number + phone
- Customer accounts (register, login, order history, change password)
- Admin API: dashboard stats, products (with image upload), categories, orders (status changes restock on cancel),
  coupons, customers, newsletter subscribers, reviews moderation, contact messages, store settings
- Security: bcrypt password hashing, JWT in httpOnly cookie (or `Authorization: Bearer`), role-based admin routes,
  rate limiting, Helmet headers, CORS allow-list, upload type/size checks

## Getting started

Requirements: **Node.js 20+**. No PostgreSQL install is needed for local development.

```bash
npm install
cp .env.example .env          # then set JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD

npm run db:local              # terminal 1 – starts a local PostgreSQL on port 5433 (data in .pgdata/)
npm run db:deploy             # terminal 2 – create the tables
npm run db:seed               #             – admin account, settings, coupons, sample catalog
npm run dev                   #             – API on http://localhost:5000
```

The admin account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` the first time `db:seed` runs.
Change the password from the admin panel after the first login.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the API with hot reload |
| `npm run build` / `npm start` | Compile to `dist/` and run in production |
| `npm run typecheck` | Type-check without emitting |
| `npm run db:local` | Zero-install local PostgreSQL for development |
| `npm run db:deploy` | Apply migrations |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Seed admin, settings, coupons and sample products (only if empty) |
| `npm run db:reset-catalog` | Re-create sample categories/products (keeps orders and users) |
| `npm run db:studio` | Open Prisma Studio |

## Environment variables

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `NODE_ENV` | `production` enables secure cookies and requires a real `JWT_SECRET` |
| `FRONTEND_ORIGIN` | Allowed CORS origin(s), comma-separated |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Token signing secret and lifetime |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin account (used by the seed) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token – admin image uploads go to Blob when set (added automatically when a Blob store is connected) |

## API overview

| Area | Endpoints |
|---|---|
| Catalog | `GET /api/settings`, `GET /api/categories`, `GET /api/products`, `GET /api/products/:slug`, `POST /api/products/:id/reviews` |
| Checkout | `POST /api/coupons/validate`, `POST /api/orders`, `GET /api/orders/track` |
| Account | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/password`, `GET /api/orders/mine` |
| Forms | `POST /api/contact`, `POST /api/subscribe` |
| Admin | `/api/admin/stats`, `/products`, `/upload`, `/categories`, `/orders`, `/coupons`, `/customers`, `/subscribers`, `/reviews`, `/messages`, `/settings` |

Sample product images are served from `/uploads` (`public/uploads/`); admin uploads go to Vercel Blob in production.

## Deployment

**Vercel (recommended):** import this repo as a Vercel project (Express is detected automatically from
`src/index.ts`), connect a **Neon** PostgreSQL database and a **public Blob** store from the Storage tab, and set
`JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_ORIGIN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Run `npm run db:deploy` and
`npm run db:seed` once from your computer against the Neon direct connection string. Sample images in
`public/uploads` are served by Vercel's CDN; admin uploads are stored in Vercel Blob.

**Any Node host:** `npm ci && npm run build && npm run db:deploy && npm run db:seed`, then `npm start` with
`NODE_ENV=production`, a strong `JWT_SECRET` and `FRONTEND_ORIGIN`. Keep `public/uploads/` on persistent storage.

## Project structure

```
prisma/
  schema.prisma          database models
  migrations/            SQL migrations
  seed.ts, seed-data.ts  admin account, settings, coupons, sample catalog
src/
  index.ts               entry point (exports the app for Vercel, listens locally)
  create-app.ts          Express app setup
  config.ts              environment configuration
  routes/                catalog, auth, orders, admin
  services/              order, coupon, product, settings logic
  middleware/            JWT auth, error handling, rate limiting
  lib/                   Prisma client, JWT helpers, validation utilities
scripts/local-db.ts      local PostgreSQL for development
public/uploads/          sample product images (served by Vercel's CDN)
```
