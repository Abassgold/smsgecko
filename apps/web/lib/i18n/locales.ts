/**
 * The languages SMSGecko publishes a translated landing page in. `path` is the URL (/es, /pt ...), `hreflang` is the
 * code search engines expect, `name` is the language written in itself (for the language links).
 */
export const LOCALES = [
  { path: 'es', hreflang: 'es', name: 'Español', dir: 'ltr' },
  { path: 'pt', hreflang: 'pt', name: 'Português', dir: 'ltr' },
  { path: 'fr', hreflang: 'fr', name: 'Français', dir: 'ltr' },
  { path: 'ar', hreflang: 'ar', name: 'العربية', dir: 'rtl' },
  { path: 'hi', hreflang: 'hi', name: 'हिन्दी', dir: 'ltr' },
] as const;

export type LocalePath = (typeof LOCALES)[number]['path'];

export const isLocalePath = (v: string): v is LocalePath => LOCALES.some((l) => l.path === v);

/** hreflang → path for every language page, plus English at "/" and x-default, for <link rel="alternate">. */
export function languageAlternates(): Record<string, string> {
  return {
    en: '/',
    ...Object.fromEntries(LOCALES.map((l) => [l.hreflang, `/${l.path}`])),
    'x-default': '/',
  };
}

/** Everything one translated landing page says. The English wording lives in the English home page. */
export interface HomeCopy {
  title: string;
  description: string;
  h1: string;
  lead: string;
  cta: string;
  apiCta: string;
  note: string;
  stepsTitle: string;
  steps: [string, string][];
  whyTitle: string;
  why: [string, string][];
  apiTitle: string;
  apiText: string;
  faqTitle: string;
  faq: [string, string][];
  languages: string;
}
