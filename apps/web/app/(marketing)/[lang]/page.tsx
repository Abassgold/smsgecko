import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/container';
import { Section } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { JsonLd, SITE_URL, faqLd } from '@/components/marketing/seo';
import { HOME_COPY } from '@/lib/i18n/copy';
import { LOCALES, isLocalePath, languageAlternates } from '@/lib/i18n/locales';

/**
 * Translated landing pages (/es, /pt, /fr, /ar, /hi). Only these paths exist; anything else under /[lang] is a 404.
 * The page explains the service in the visitor's language and sends them on to the (English) sign-up and docs.
 */
export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((l) => ({ lang: l.path }));
}

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocalePath(lang)) return {};
  const t = HOME_COPY[lang];
  const loc = LOCALES.find((l) => l.path === lang)!;
  return {
    title: { absolute: t.title },
    description: t.description,
    alternates: { canonical: `/${lang}`, languages: languageAlternates() },
    openGraph: { type: 'website', url: `/${lang}`, title: t.title, description: t.description, locale: loc.hreflang },
  };
}

export default async function LocalizedHome({ params }: Props) {
  const { lang } = await params;
  if (!isLocalePath(lang)) notFound();
  const t = HOME_COPY[lang];
  const loc = LOCALES.find((l) => l.path === lang)!;

  return (
    // The page <html> says English; this wrapper tells browsers and search engines the language and direction here.
    <div lang={loc.hreflang} dir={loc.dir}>
      <JsonLd data={[{ ...faqLd(t.faq.map(([q, a]) => ({ q, a }))), inLanguage: loc.hreflang }]} />

      <Container size="wide" className="pt-16 pb-8 sm:pt-24">
        <h1 className="max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-5xl">{t.h1}</h1>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted">{t.lead}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/register" size="lg">{t.cta}</Button>
          <Button href="/sms-api" size="lg" variant="secondary">{t.apiCta}</Button>
        </div>
        <p className="mt-4 text-sm text-faint">{t.note}</p>
      </Container>

      <Section className="pt-6">
        <Container size="wide">
          <h2 className="text-2xl font-bold sm:text-3xl">{t.stepsTitle}</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {t.steps.map(([title, text], i) => (
              <li key={title}>
                <Card className="h-full p-6">
                  <span className="font-mono text-sm text-accent">0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{text}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="pt-2">
        <Container size="wide">
          <h2 className="text-2xl font-bold sm:text-3xl">{t.whyTitle}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.why.map(([title, text]) => (
              <li key={title}>
                <Card className="h-full p-5">
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{text}</p>
                </Card>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="pt-2">
        <Container size="wide">
          <Card className="p-6">
            <h2 className="text-xl font-bold">{t.apiTitle}</h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-muted">{t.apiText}</p>
            <Link href="/sms-api" className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">{t.apiCta} →</Link>
          </Card>
        </Container>
      </Section>

      <Section className="pt-2">
        <Container size="wide">
          <h2 className="text-2xl font-bold sm:text-3xl">{t.faqTitle}</h2>
          <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface/60">
            {t.faq.map(([q, a]) => (
              <details key={q} className="px-6 py-4">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">{q}</summary>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </Container>
      </Section>

      {/* Links to every language, so people and search engines can move between them. */}
      <Container size="wide" className="pb-6">
        <nav aria-label={t.languages}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li><Link href="/" hrefLang="en" lang="en" className="font-medium text-muted hover:text-text">English</Link></li>
            {LOCALES.map((l) => (
              <li key={l.path}>
                <Link href={`/${l.path}`} hrefLang={l.hreflang} lang={l.hreflang} className={`font-medium hover:text-text ${l.path === lang ? 'text-accent' : 'text-muted'}`}>
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', inLanguage: loc.hreflang, name: t.title, url: `${SITE_URL}/${lang}` }} />
    </div>
  );
}
