import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { Section } from '@/components/ui/section';
import { catalogGet, type CatalogPagesData } from '@/lib/server-api';
import { MIN_STOCKED_FOR_PAGE } from '@/lib/indexing';

// Rendered per request, never at build time: the catalog comes from the API, which may be down or restarting while this
// app builds (a 502 there failed a production deploy). The data itself is cached for 5 minutes by fetch.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SMS verification numbers by service',
  description: 'Pick a service such as WhatsApp or Telegram and see which countries have numbers in stock, with live prices.',
  alternates: { canonical: '/services' },
};

export default async function ServicesHub() {
  const data = await catalogGet<CatalogPagesData>('/pages', 300);
  const list = (data?.services ?? []).filter((s) => s.stockedCountries >= MIN_STOCKED_FOR_PAGE).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Container size="wide" className="pt-14">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">SMS verification numbers by service</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-muted">Choose a service to see the countries with numbers in stock and their live prices.</p>
      <Section className="pt-8">
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((s) => (
            <li key={s.slug}>
              <Link href={`/services/${s.slug}`} className="text-[15px] hover:text-accent">{s.name}</Link>{' '}
              <span className="text-xs text-faint">{s.stockedCountries} countries</span>
            </li>
          ))}
        </ul>
      </Section>
    </Container>
  );
}
