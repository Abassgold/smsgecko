import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Application } from 'express';
import { makeInject } from './inject.js';
import { buildApp } from '../app.js';
import { slugify } from '../services/catalog.service.js';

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
