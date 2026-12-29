import type { MetadataRoute } from 'next';
import { POSTS } from '@/lib/blog';
import { catalogGet, type CatalogPagesData } from '@/lib/server-api';
import { MIN_STOCKED_FOR_PAGE } from '@/lib/indexing';
import { LETTERS, listedServices } from '@/lib/az';
import { LOCALES } from '@/lib/i18n/locales';

const SITE_URL = 'https://www.smsgecko.com';

const ROUTES: Array<{ path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly'; lastModified?: string }> = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  { path: '/pricing', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/platforms', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/sms-api', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/sms-activate-alternative', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/docs', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/docs/v2', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/blog', priority: 0.6, changeFrequency: 'weekly' },
  ...POSTS.map((p) => ({ path: `/blog/${p.slug}`, priority: 0.6, changeFrequency: 'monthly' as const, lastModified: p.date })),
  { path: '/country', priority: 0.7, changeFrequency: 'daily' },
  { path: '/services', priority: 0.7, changeFrequency: 'daily' },
  ...LOCALES.map((l) => ({ path: `/${l.path}`, priority: 0.5, changeFrequency: 'monthly' as const })),
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/login', priority: 0.3, changeFrequency: 'monthly' },
  { path: '/register', priority: 0.5, changeFrequency: 'monthly' },
];

// Built per request (the catalog data is cached for an hour by fetch), so an API that is down during a deploy cannot
// freeze a catalog-less sitemap into the build. Only catalog pages with enough stock are listed (the rest are noindex).
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only blog posts carry a real date. Stamping every URL with "now" on each request teaches crawlers that nothing
  // here can be trusted as a change signal, so the other pages leave lastModified out.
  const fixed = ROUTES.map(({ path, priority, changeFrequency, lastModified }) => ({
    url: `${SITE_URL}${path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  }));
  // If the API is down or has no fresh catalog, list the fixed pages only: a partial sitemap beats a failed one.
  let pages: CatalogPagesData | null = null;
  try {
    pages = await catalogGet<CatalogPagesData>('/pages', 3600);
  } catch {
    pages = null;
  }
  const catalog: MetadataRoute.Sitemap = [
    ...(pages?.countries ?? []).filter((c) => c.stockedServices >= MIN_STOCKED_FOR_PAGE).map((c) => ({ url: `${SITE_URL}/country/${c.slug}`, changeFrequency: 'daily' as const, priority: 0.6 })),
    ...(pages?.services ?? []).filter((s) => s.stockedCountries >= MIN_STOCKED_FOR_PAGE).map((s) => ({ url: `${SITE_URL}/services/${s.slug}`, changeFrequency: 'daily' as const, priority: 0.6 })),
  ];
  const { byLetter } = listedServices(pages);
  const letters: MetadataRoute.Sitemap = LETTERS.filter((l) => byLetter.has(l)).map((l) => ({ url: `${SITE_URL}/services-az/${l}`, changeFrequency: 'weekly' as const, priority: 0.5 }));
  return [...fixed, ...letters, ...catalog];
}
