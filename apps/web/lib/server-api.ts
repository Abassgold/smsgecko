/**
 * Server-side reads of the public catalog (no cookies, no login) for the search-engine pages. null = unknown slug (404).
 * Any other failure THROWS, so Next never caches an empty or error page: crawlers see a 5xx and retry later.
 */
const API = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

export async function catalogGet<T>(path: string, revalidate = 60): Promise<T | null> {
  const res = await fetch(`${API}/api/v1/catalog${path}`, { next: { revalidate } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`catalog ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export interface CountryOffersData {
  country: { slug: string; name: string; flagEmoji: string; dialCode: string };
  offers: Array<{ service: string; serviceSlug: string; priceMicro: number; stock: number | null }>;
}
export interface ServiceOffersData {
  service: { slug: string; name: string };
  offers: Array<{ country: string; countrySlug: string; flagEmoji: string; priceMicro: number; stock: number | null }>;
}
export interface CatalogPagesData {
  services: Array<{ slug: string; name: string; stockedCountries: number }>;
  countries: Array<{ slug: string; name: string; stockedServices: number }>;
}
