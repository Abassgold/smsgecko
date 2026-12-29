import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { Section } from '@/components/ui/section';
import { LETTERS, letterLabel, listedServices } from '@/lib/az';
import { catalogGet, type CatalogPagesData } from '@/lib/server-api';

// Rendered per request, never at build time: the catalog comes from the API, which may be down or restarting while this
// app builds (a 502 there failed a production deploy). The data itself is cached for 5 minutes by fetch.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SMS verification numbers by service',
  description: 'Pick a service such as WhatsApp or Telegram and see which countries have numbers in stock, with live prices. Start with the most available or browse A to Z.',
  alternates: { canonical: '/services' },
};

export default async function ServicesHub() {
  const { all, byLetter } = listedServices(await catalogGet<CatalogPagesData>('/pages', 300));
  // The ones with numbers in the most countries first: the most useful starting point, with no editorial judgement.
  const top = [...all].sort((a, b) => b.stockedCountries - a.stockedCountries || a.name.localeCompare(b.name)).slice(0, 36);
  return (
    <Container size="wide" className="pt-14">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">SMS verification numbers by service</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-muted">
        Pick a service, or browse all {all.length} by letter. Each page shows live prices and the countries with numbers in stock.
      </p>

      <Section className="pt-8">
        <h2 className="text-xl font-bold">Available in the most countries</h2>
        <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {top.map((s) => (
            <li key={s.slug}>
              <Link href={`/services/${s.slug}`} className="text-[15px] hover:text-accent">{s.name}</Link>{' '}
              <span className="text-xs text-faint">{s.stockedCountries} countries</span>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-xl font-bold">Browse A to Z</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LETTERS.filter((l) => byLetter.has(l)).map((l) => (
            <li key={l}>
              <Link href={`/services-az/${l}`} className="inline-flex min-w-[3.25rem] flex-col items-center rounded-lg border border-border px-3 py-2 hover:border-accent">
                <span className="text-base font-bold">{letterLabel(l)}</span>
                <span className="text-[11px] text-faint">{byLetter.get(l)!.length}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">
          Looking for a country instead? See <Link href="/country" className="font-medium text-accent hover:underline">all countries</Link>.
        </p>
      </Section>
    </Container>
  );
}
