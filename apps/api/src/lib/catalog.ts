import type { ResolvedSettings } from './settings.js';

/** ISO 3166-1 alpha-2 → flag emoji (regional-indicator pair). '🏳️' fallback. */
export function iso2ToFlag(iso2?: string | null): string {
  const c = (iso2 ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return '🏳️';
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + (ch.charCodeAt(0) - 65)));
}

type MarkupSettings = Pick<ResolvedSettings, 'numberMarkupPercent' | 'numberMarkupFlatMicro'>;

/** Provider raw price (micro-USD) → the customer-facing price with the admin markup. */
export function sellPriceMicro(rawMicro: number, s: MarkupSettings): number {
  const withPct = rawMicro * (1 + (s.numberMarkupPercent || 0) / 100);
  return Math.round(withPct) + (s.numberMarkupFlatMicro || 0);
}

/* ---------------- offer ids ---------------- */

/**
 * An offer id names one price tier of a service×country:
 *   "<serviceCode>::<countryCode>"        → the cheapest tier (index 0)
 *   "<serviceCode>::<countryCode>::<i>"   → tier i (0-based, cheapest-first)
 */
export function buildOfferId(serviceCode: string, countryCode: string, tierIndex = 0): string {
  return tierIndex > 0
    ? `${serviceCode}::${countryCode}::${tierIndex}`
    : `${serviceCode}::${countryCode}`;
}

export function parseOfferId(
  id: string,
): { serviceCode: string; countryCode: string; tierIndex: number } | null {
  const parts = String(id).split('::');
  if (parts.length < 2 || parts.length > 3) return null;
  const [serviceCode, countryCode, rawIdx] = parts;
  if (!serviceCode || !countryCode) return null;
  const tierIndex = rawIdx === undefined ? 0 : Number(rawIdx);
  if (!Number.isInteger(tierIndex) || tierIndex < 0) return null;
  return { serviceCode, countryCode, tierIndex };
}

/* ---------------- short-lived in-memory cache for provider catalog lists ---------------- */

interface CacheEntry {
  data: unknown;
  at: number;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 300_000; // 5 min

export async function catalogCached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T;
  const data = await load();
  cache.set(key, { data, at: Date.now() });
  return data;
}

/* ---------------- finished page views: small, bounded, one computation at a time ---------------- */

/**
 * For the public catalog pages. Unlike catalogCached it (1) keeps at most VIEW_MAX finished results, oldest dropped
 * first, so crawling 200 countries can never pile up in memory; (2) shares one in-flight computation between
 * simultaneous requests for the same key; (3) never caches a result `cacheable` rejects (a "not ready yet" answer);
 * and (4) lets at most HEAVY_MAX computations run at once, the rest wait. Cache the FINISHED view, never the large
 * intermediate maps it was built from: a heap-out-of-memory crash on a Starter instance came from caching those.
 */
const VIEW_TTL_MS = 300_000;
const VIEW_MAX = 300;
const HEAVY_MAX = 2;
const views = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<unknown>>();
let heavyActive = 0;
const heavyQueue: Array<() => void> = [];

async function heavy<T>(fn: () => Promise<T>): Promise<T> {
  if (heavyActive >= HEAVY_MAX) await new Promise<void>((resolve) => heavyQueue.push(resolve));
  heavyActive++;
  try {
    return await fn();
  } finally {
    heavyActive--;
    heavyQueue.shift()?.();
  }
}

export async function viewCached<T>(
  key: string,
  load: () => Promise<T>,
  cacheable: (data: T) => boolean = () => true,
): Promise<T> {
  const hit = views.get(key);
  if (hit && Date.now() - hit.at < VIEW_TTL_MS) return hit.data as T;
  const running = pending.get(key);
  if (running) return running as Promise<T>;
  const p = heavy(load)
    .then((data) => {
      if (cacheable(data)) {
        views.delete(key);
        views.set(key, { data, at: Date.now() });
        while (views.size > VIEW_MAX) views.delete(views.keys().next().value as string);
      }
      return data;
    })
    .finally(() => pending.delete(key));
  pending.set(key, p);
  return p;
}

export function bustCatalogCache(): void {
  cache.clear();
  views.clear();
}
