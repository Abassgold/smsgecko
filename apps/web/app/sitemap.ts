import type { MetadataRoute } from 'next';
import { POSTS } from '@/lib/blog';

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
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/login', priority: 0.3, changeFrequency: 'monthly' },
  { path: '/register', priority: 0.5, changeFrequency: 'monthly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  // Only blog posts carry a real date. Stamping every URL with "now" on each request teaches crawlers that nothing
  // here can be trusted as a change signal, so the other pages leave lastModified out.
  return ROUTES.map(({ path, priority, changeFrequency, lastModified }) => ({
    url: `${SITE_URL}${path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  }));
}
