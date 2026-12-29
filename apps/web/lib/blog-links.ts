/**
 * Where each blog post sends readers: the API, docs and catalog pages that match its topic. Shown under the article as
 * "Related pages". Only fixed pages that always exist go here: individual /services/<slug> and /country/<slug> pages
 * depend on what the live catalog has, so the posts link to the two index pages instead.
 */
export type RelatedLink = [label: string, href: string];

const API: RelatedLink[] = [['SMS verification API', '/sms-api'], ['API documentation', '/docs'], ['REST API v2 documentation', '/docs/v2']];
const CATALOG: RelatedLink[] = [['Numbers by service', '/services'], ['Numbers by country', '/country'], ['Pricing', '/pricing']];

export const RELATED: Record<string, RelatedLink[]> = {
  'sms-verification-api-guide': [...API, ['SMS-Activate alternative', '/sms-activate-alternative'], ...CATALOG],
  'switch-from-sms-activate-api': [['SMS-Activate alternative: migration guide', '/sms-activate-alternative'], ...API, ['Pricing', '/pricing']],
  'run-an-otp-reseller-bot-on-an-sms-api': [...API, ...CATALOG, ['FAQ', '/faq']],
};

export const DEFAULT_RELATED: RelatedLink[] = [...API, ...CATALOG];
