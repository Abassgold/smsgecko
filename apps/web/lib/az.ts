import { MIN_STOCKED_FOR_PAGE } from '@/lib/indexing';
import type { CatalogPagesData } from '@/lib/server-api';

/** Route keys of the A–Z pages: a–z, "0-9" for names starting with a digit. Slugs are Latin-only, so nothing else occurs. */
export const LETTERS = [...'abcdefghijklmnopqrstuvwxyz', '0-9'] as const;
export type Letter = (typeof LETTERS)[number];

export function letterOf(slug: string): Letter {
  const c = slug.charAt(0).toLowerCase();
  return c >= '0' && c <= '9' ? '0-9' : (c as Letter);
}

export const letterLabel = (l: Letter) => (l === '0-9' ? '0-9' : l.toUpperCase());

export const isLetter = (v: string): v is Letter => (LETTERS as readonly string[]).includes(v);

type ServiceRow = CatalogPagesData['services'][number];

/** Services worth linking: the same stock rule as the sitemap, so the lists never send crawlers to noindex pages. */
export function listedServices(data: CatalogPagesData | null): { all: ServiceRow[]; byLetter: Map<Letter, ServiceRow[]> } {
  const all = (data?.services ?? []).filter((s) => s.stockedCountries >= MIN_STOCKED_FOR_PAGE);
  const byLetter = new Map<Letter, ServiceRow[]>();
  for (const s of [...all].sort((a, b) => a.name.localeCompare(b.name))) {
    const l = letterOf(s.slug);
    byLetter.set(l, [...(byLetter.get(l) ?? []), s]);
  }
  return { all, byLetter };
}
