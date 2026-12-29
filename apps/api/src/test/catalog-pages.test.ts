import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Application } from 'express';
import { makeInject } from './inject.js';
import { buildApp } from '../app.js';
import { slugify } from '../services/catalog.service.js';
import { bustCatalogCache, viewCached } from '../lib/catalog.js';
import { makeCatalog } from './factories.js';
import { resetStoredCatalogMemo, syncCatalog } from '../services/catalogSync.js';

describe('slugify', () => {
  it('makes readable ascii slugs', () => {
    expect(slugify('WhatsApp')).toBe('whatsapp');
    expect(slugify('Côte d’Ivoire')).toBe('cote-d-ivoire');
    expect(slugify('Procter & Gamble')).toBe('procter-and-gamble');
    expect(slugify('  Mail.ru  ')).toBe('mail-ru');
  });
  it('gives names with no latin letters no slug, so they get no page', () => {
    expect(slugify('Яндекс')).toBe('');
    expect(slugify('***')).toBe('');
  });
});

let app: Application;
let inject: ReturnType<typeof makeInject>;
beforeAll(async () => {
  app = await buildApp({ logger: false });
  inject = makeInject(app);
});
afterAll(() => undefined);

describe('public catalog page endpoints', () => {
  it('answer 404 for an unknown country or service slug, without a login', async () => {
    const c = await inject({ method: 'GET', url: '/api/v1/catalog/country-offers?country=no-such-country' });
    expect(c.statusCode).toBe(404);
    const s = await inject({ method: 'GET', url: '/api/v1/catalog/service-offers?service=no-such-service' });
    expect(s.statusCode).toBe(404);
  });

  it('lists a service across countries, cheapest first, by its readable slug', async () => {
    const list = await inject({ method: 'GET', url: '/api/v1/catalog/services' });
    const first = (list.json() as Array<{ name: string }>)[0]!;
    const slug = slugify(first.name);
    const res = await inject({ method: 'GET', url: `/api/v1/catalog/service-offers?service=${slug}` });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { service: { slug: string; name: string }; offers: Array<{ countrySlug: string; priceMicro: number }> };
    expect(body.service.name).toBe(first.name);
    expect(body.offers.length).toBeGreaterThan(1);
    const prices = body.offers.map((o) => o.priceMicro);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(body.offers.every((o) => o.countrySlug.length > 0)).toBe(true);
  });
});

describe('catalog pages read the stored catalog without holding it in memory', () => {
  it('counts stocked offers per service and country, and serves a country page from the stored copy', async () => {
    bustCatalogCache();
    resetStoredCatalogMemo();
    const cat = await makeCatalog({ priceMicro: 250_000, stock: 7 });
    // Nothing synced yet: not ready, so a 503 that is never cached.
    expect((await inject({ method: 'GET', url: '/api/v1/catalog/pages' })).statusCode).toBe(503);

    await syncCatalog();
    resetStoredCatalogMemo();
    const pages = (await inject({ method: 'GET', url: '/api/v1/catalog/pages' })).json() as {
      services: Array<{ slug: string; stockedCountries: number }>;
      countries: Array<{ slug: string; stockedServices: number }>;
    };
    expect(pages.services.find((x) => x.slug === slugify(cat.serviceCode))?.stockedCountries).toBe(1);
    expect(pages.countries.find((x) => x.slug === slugify(cat.countryCode))?.stockedServices).toBe(1);

    const res = await inject({ method: 'GET', url: `/api/v1/catalog/country-offers?country=${slugify(cat.countryCode)}` });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { offers: Array<{ serviceSlug: string; priceMicro: number; stock: number | null }> };
    expect(body.offers.map((o) => o.serviceSlug)).toEqual([slugify(cat.serviceCode)]);
    expect(body.offers[0]!.stock).toBe(7);
  });
});

describe('viewCached', () => {
  it('shares one computation between simultaneous requests and then serves the finished result', async () => {
    bustCatalogCache();
    let runs = 0;
    const load = async () => {
      runs++;
      await new Promise((r) => setTimeout(r, 20));
      return { n: runs };
    };
    const [a, b, c] = await Promise.all([viewCached('k1', load), viewCached('k1', load), viewCached('k1', load)]);
    expect(runs).toBe(1);
    expect([a.n, b.n, c.n]).toEqual([1, 1, 1]);
    expect((await viewCached('k1', load)).n).toBe(1);
    expect(runs).toBe(1);
  });

  it('never caches a failure or a result the caller says is not ready', async () => {
    bustCatalogCache();
    let runs = 0;
    await expect(viewCached('k2', async () => { runs++; throw new Error('boom'); })).rejects.toThrow('boom');
    expect(await viewCached('k2', async () => { runs++; return 'unavailable'; }, (d) => d !== 'unavailable')).toBe('unavailable');
    expect(await viewCached('k2', async () => { runs++; return 'ready'; }, (d) => d !== 'unavailable')).toBe('ready');
    expect(runs).toBe(3);
  });

  it('runs at most two computations at a time', async () => {
    bustCatalogCache();
    let active = 0;
    let peak = 0;
    const load = () => async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 15));
      active--;
      return 1;
    };
    await Promise.all(['a', 'b', 'c', 'd', 'e'].map((k) => viewCached(`h-${k}`, load())));
    expect(peak).toBeLessThanOrEqual(2);
  });

  it('keeps a bounded number of finished results', async () => {
    bustCatalogCache();
    let runs = 0;
    for (let i = 0; i < 320; i++) await viewCached(`b-${i}`, async () => { runs++; return i; });
    expect(runs).toBe(320);
    await viewCached('b-0', async () => { runs++; return 0; }); // oldest was dropped, so it recomputes
    expect(runs).toBe(321);
    await viewCached('b-319', async () => { runs++; return 319; }); // newest is still cached
    expect(runs).toBe(321);
  });
});
