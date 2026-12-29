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
  title: 'Virtual phone numbers by country',
  description: 'Pick a country and see which verification services have numbers in stock, with live prices.',
  alternates: { canonical: '/country' },
};

export default async function CountriesHub() {
  const data = await catalogGet<CatalogPagesData>('/pages', 300);
  const list = (data?.countries ?? []).filter((c) => c.stockedServices >= MIN_STOCKED_FOR_PAGE).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Container size="wide" className="pt-14">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Virtual phone numbers by country</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-muted">Choose a country to see the services with numbers in stock and their live prices.</p>
      <Section className="pt-8">
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((c) => (
            <li key={c.slug}>
              <Link href={`/country/${c.slug}`} className="text-[15px] hover:text-accent">{c.name}</Link>{' '}
              <span className="text-xs text-faint">{c.stockedServices} services</span>
            </li>
          ))}
        </ul>
      </Section>
    </Container>
  );
}
