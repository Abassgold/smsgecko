import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/container';
import { Section } from '@/components/ui/section';
import { JsonLd, breadcrumbLd } from '@/components/marketing/seo';
import { LETTERS, isLetter, letterLabel, listedServices } from '@/lib/az';
import { catalogGet, type CatalogPagesData } from '@/lib/server-api';

export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ letter: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { letter } = await params;
  if (!isLetter(letter)) return {};
  const { byLetter } = listedServices(await catalogGet<CatalogPagesData>('/pages', 300));
  const n = byLetter.get(letter)?.length ?? 0;
  return {
    title: `Services starting with ${letterLabel(letter)}: SMS verification numbers`,
    description: `Receive SMS verification codes for ${n || 'the'} services starting with ${letterLabel(letter)}. Each page shows live prices and the countries in stock.`,
    alternates: { canonical: `/services-az/${letter}` },
    // An empty letter has nothing to offer a search result.
    ...(n === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ServicesLetterPage({ params }: Props) {
  const { letter } = await params;
  if (!isLetter(letter)) notFound();
  const { byLetter } = listedServices(await catalogGet<CatalogPagesData>('/pages', 300));
  const list = byLetter.get(letter) ?? [];
  const label = letterLabel(letter);
  return (
    <Container size="wide" className="pt-14">
      <nav className="text-xs text-muted">
        <Link href="/services" className="hover:text-accent">Services</Link> / <span>{label}</span>
      </nav>
      <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Services starting with {label}</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-muted">
        {list.length ? `${list.length} services. ` : ''}Each page shows live prices and the countries with numbers in stock.
      </p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {LETTERS.filter((l) => byLetter.has(l) || l === letter).map((l) => (
          <li key={l}>
            <Link
              href={`/services-az/${l}`}
              aria-current={l === letter ? 'page' : undefined}
              className={`inline-flex min-w-[2.5rem] justify-center rounded-lg border px-3 py-1.5 text-sm font-semibold ${l === letter ? 'border-accent text-accent' : 'border-border text-muted hover:text-text'}`}
            >
              {letterLabel(l)}
            </Link>
          </li>
        ))}
      </ul>
      <Section className="pt-8">
        {list.length ? (
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="text-[15px] hover:text-accent">{s.name}</Link>{' '}
                <span className="text-xs text-faint">{s.stockedCountries} countries</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No services with numbers in stock start with {label} right now.</p>
        )}
      </Section>
      <JsonLd data={breadcrumbLd([['Services', '/services'], [`Services starting with ${label}`, `/services-az/${letter}`]])} />
    </Container>
  );
}
