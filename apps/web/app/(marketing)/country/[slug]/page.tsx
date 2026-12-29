import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/container';
import { Section } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Accordion, type QA } from '@/components/ui/accordion';
import { JsonLd, breadcrumbLd, faqLd } from '@/components/marketing/seo';
import { formatUsd } from '@/lib/format';
import { catalogGet, type CountryOffersData } from '@/lib/server-api';
import { MIN_STOCKED_FOR_PAGE } from '@/lib/indexing';
import { withArticle } from '@/lib/country';
import { countryGuide } from '@/lib/guides';
import { GuideSection } from '@/components/marketing/guide-section';

// Built on the first visit, then served from cache and rebuilt at most once a minute (prices and stock are at most 60 s old).
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const stocked = (d: CountryOffersData) => d.offers.filter((o) => (o.stock ?? 1) > 0 && o.priceMicro > 0);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await catalogGet<CountryOffersData>(`/country-offers?country=${encodeURIComponent(slug)}`);
  if (!data) return {};
  const c = data.country;
  const n = stocked(data).length;
  return {
    title: `${c.name} virtual phone numbers for SMS verification`,
    description: `Receive SMS verification codes on ${c.name}${c.dialCode ? ` (+${c.dialCode})` : ''} numbers for WhatsApp, Telegram, Google and more. ${n ? `${n} services in stock now, ` : ''}pay per number, refunded automatically if no SMS arrives.`,
    alternates: { canonical: `/country/${c.slug}` },
    // A country with almost nothing in stock is a thin page: keep it out of search results until it has more.
    ...(n < MIN_STOCKED_FOR_PAGE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CountryPage({ params }: Props) {
  const { slug } = await params;
  const data = await catalogGet<CountryOffersData>(`/country-offers?country=${encodeURIComponent(slug)}`);
  if (!data) notFound();
  const c = data.country;
  const inStock = stocked(data);
  const byPrice = [...inStock].sort((a, b) => a.priceMicro - b.priceMicro);
  const cheapest = byPrice[0];
  const dearest = byPrice[byPrice.length - 1];
  const guide = countryGuide(c.slug);
  const sample = inStock.slice(0, 6).map((o) => o.service).join(', ');

  const faqs: QA[] = [
    {
      q: `Which services work with ${withArticle(c.name)} number?`,
      a: inStock.length
        ? `SMSGecko currently has ${c.name} numbers in stock for ${inStock.length} services, including ${sample}. The list above shows each price and how many numbers are left.`
        : `There is no ${c.name} stock right now. Stock changes through the day, so check back soon or try another country.`,
    },
    ...(cheapest && dearest
      ? [{ q: `How much is ${withArticle(c.name)}${c.dialCode ? ` (+${c.dialCode})` : ''} number?`, a: `Prices for ${c.name} numbers currently run from ${formatUsd(cheapest.priceMicro)} (${cheapest.service}) up to ${formatUsd(dearest.priceMicro)} (${dearest.service}). You pay per number, and the order is refunded automatically if no SMS arrives before it expires.` }]
      : []),
    ...(c.dialCode ? [{ q: `What is the dialing code for ${c.name}?`, a: `${c.name} numbers start with +${c.dialCode}. Enter the number exactly as shown on your order when the service asks for a phone number.` }] : []),
  ];

  return (
    <>
      <Container size="wide" className="pt-14 pb-6">
        <nav className="text-xs text-muted">
          <Link href="/country" className="hover:text-accent">Countries</Link> / <span>{c.name}</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
          {c.flagEmoji} {c.name} numbers{c.dialCode ? ` (+${c.dialCode})` : ''}
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
          Receive SMS verification codes on {withArticle(c.name)} number for any of these services. Pay per number; if no SMS arrives, the order is refunded to your balance automatically.
        </p>
      </Container>

      <Section className="pt-2">
        <Container size="wide">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.offers.map((o) => (
              <li key={o.serviceSlug}>
                <Card className="flex items-center justify-between gap-3 p-4">
                  <Link href={`/services/${o.serviceSlug}`} className="font-semibold hover:text-accent">{o.service}</Link>
                  <span className="text-sm">
                    <b>{formatUsd(o.priceMicro)}</b>{' '}
                    <span className="text-muted">· {(o.stock ?? 1) > 0 ? (o.stock != null ? `${o.stock} left` : 'in stock') : 'sold out'}</span>
                  </span>
                </Card>
              </li>
            ))}
          </ul>

          {guide && <GuideSection title={`Using ${withArticle(c.name)} number`} guide={guide} />}

          {byPrice.length > 1 && (
            <div className="mt-10 max-w-2xl text-[15px] leading-relaxed text-muted">
              <h2 className="text-xl font-bold text-text">Cheapest {c.name} numbers right now</h2>
              <ul className="mt-3 space-y-1.5">
                {byPrice.slice(0, 5).map((o) => (
                  <li key={o.serviceSlug}>
                    <Link href={`/services/${o.serviceSlug}`} className="font-medium text-accent hover:underline">{o.service}</Link>: {formatUsd(o.priceMicro)}{o.stock != null ? `, ${o.stock} in stock` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {faqs.length > 0 && (
            <div className="mt-10 max-w-2xl">
              <h2 className="mb-4 text-xl font-bold">{c.name} numbers: questions</h2>
              <Accordion items={faqs} />
            </div>
          )}

          <div className="mt-10">
            <Button href="/register" size="lg">Get {withArticle(c.name)} number</Button>
          </div>
        </Container>
      </Section>
      <JsonLd data={[breadcrumbLd([['Countries', '/country'], [c.name, `/country/${c.slug}`]]), ...(faqs.length ? [faqLd(faqs)] : [])]} />
    </>
  );
}
