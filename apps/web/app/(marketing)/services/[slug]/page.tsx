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
import { catalogGet, type ServiceOffersData } from '@/lib/server-api';
import { MIN_STOCKED_FOR_PAGE } from '@/lib/indexing';
import { withArticle } from '@/lib/country';
import { serviceGuide } from '@/lib/guides';
import { GuideSection } from '@/components/marketing/guide-section';

export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const stocked = (d: ServiceOffersData) => d.offers.filter((o) => (o.stock ?? 1) > 0 && o.priceMicro > 0);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await catalogGet<ServiceOffersData>(`/service-offers?service=${encodeURIComponent(slug)}`);
  if (!data) return {};
  const n = stocked(data).length;
  const name = data.service.name;
  return {
    title: `${name} verification numbers: receive the SMS code online`,
    description: `Get a virtual number to receive your ${name} verification code. ${n ? `Numbers in ${n} countries, ` : ''}pay per number, refunded automatically if no SMS arrives.`,
    alternates: { canonical: `/services/${data.service.slug}` },
    ...(n < MIN_STOCKED_FOR_PAGE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const data = await catalogGet<ServiceOffersData>(`/service-offers?service=${encodeURIComponent(slug)}`);
  if (!data) notFound();
  const name = data.service.name;
  const inStock = stocked(data); // already sorted cheapest first by the API
  const cheapest = inStock[0];
  const dearest = inStock[inStock.length - 1];
  const guide = serviceGuide(data.service.slug);
  const sample = inStock.slice(0, 6).map((o) => o.country).join(', ');

  const faqs: QA[] = [
    {
      q: `Which countries can I use for ${name}?`,
      a: inStock.length
        ? `SMSGecko currently has ${name} numbers in stock for ${inStock.length} countries, including ${sample}. The list above shows each price and how many numbers are left.`
        : `There is no ${name} stock right now. Stock changes through the day, so check back soon.`,
    },
    ...(cheapest && dearest
      ? [{ q: `How much is ${withArticle(name)} verification number?`, a: `Prices for ${name} numbers currently run from ${formatUsd(cheapest.priceMicro)} (${cheapest.country}) up to ${formatUsd(dearest.priceMicro)} (${dearest.country}). You pay per number, and the order is refunded automatically if no SMS arrives before it expires.` }]
      : []),
  ];

  return (
    <>
      <Container size="wide" className="pt-14 pb-6">
        <nav className="text-xs text-muted">
          <Link href="/services" className="hover:text-accent">Services</Link> / <span>{name}</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{name} verification numbers</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
          Receive the {name} SMS code on a virtual number from any of these countries. Pay per number; if no SMS arrives, the order is refunded to your balance automatically.
        </p>
      </Container>

      <Section className="pt-2">
        <Container size="wide">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.offers.map((o) => (
              <li key={o.countrySlug}>
                <Card className="flex items-center justify-between gap-3 p-4">
                  <Link href={`/country/${o.countrySlug}`} className="font-semibold hover:text-accent">{o.flagEmoji} {o.country}</Link>
                  <span className="text-sm">
                    <b>{formatUsd(o.priceMicro)}</b>{' '}
                    <span className="text-muted">· {(o.stock ?? 1) > 0 ? (o.stock != null ? `${o.stock} left` : 'in stock') : 'sold out'}</span>
                  </span>
                </Card>
              </li>
            ))}
          </ul>

          {guide && <GuideSection title={`Using a number for ${name}`} guide={guide} />}

          {inStock.length > 1 && (
            <div className="mt-10 max-w-2xl text-[15px] leading-relaxed text-muted">
              <h2 className="text-xl font-bold text-text">Cheapest countries for {name}</h2>
              <ul className="mt-3 space-y-1.5">
                {inStock.slice(0, 5).map((o) => (
                  <li key={o.countrySlug}>
                    <Link href={`/country/${o.countrySlug}`} className="font-medium text-accent hover:underline">{o.country}</Link>: {formatUsd(o.priceMicro)}{o.stock != null ? `, ${o.stock} in stock` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-10 max-w-2xl">
            <h2 className="mb-4 text-xl font-bold">{name} numbers: questions</h2>
            <Accordion items={faqs} />
          </div>

          <div className="mt-10">
            <Button href="/register" size="lg">Get {withArticle(name)} number</Button>
          </div>
        </Container>
      </Section>
      <JsonLd data={[breadcrumbLd([['Services', '/services'], [name, `/services/${data.service.slug}`]]), faqLd(faqs)]} />
    </>
  );
}
