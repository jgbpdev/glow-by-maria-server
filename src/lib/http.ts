import type { z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const badRequest = (msg: string) => new HttpError(400, msg);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);

/** Validate input with a zod schema; throws a 400 with the first friendly message. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) throw badRequest(r.error.issues[0]?.message || 'Invalid input.');
  return r.data;
}

export const toInt = (v: unknown): number | undefined => {
  const n = Number(v);
  return Number.isInteger(n) ? n : undefined;
};

export const idParam = (v: unknown): number => {
  const n = toInt(v);
  if (!n || n < 1) throw badRequest('Invalid id.');
  return n;
};

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const BD_PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;
export const normPhone = (p: string) => p.replace(/[\s-]/g, '');
