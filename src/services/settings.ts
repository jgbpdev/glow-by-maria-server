import { prisma } from '../lib/prisma';

export const PUBLIC_SETTING_KEYS = [
  'storeName', 'tagline', 'phone', 'email', 'address', 'instagram', 'facebook', 'whatsapp',
  'shippingInside', 'shippingOutside', 'freeShippingMin', 'bkashNumber', 'announcement',
] as const;
export type SettingKey = (typeof PUBLIC_SETTING_KEYS)[number];

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await prisma.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(PUBLIC_SETTING_KEYS.map((k) => [k, map[k] ?? ''])) as Record<SettingKey, string>;
}

export async function shippingFor(zone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA', amount: number) {
  const s = await getSettings();
  const freeMin = Number(s.freeShippingMin) || 0;
  if (freeMin > 0 && amount >= freeMin) return 0;
  return Number(zone === 'INSIDE_DHAKA' ? s.shippingInside : s.shippingOutside) || 0;
}
