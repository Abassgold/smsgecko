import { asyncHandler } from '../lib/asyncHandler.js';
import { valid } from '../middleware/validation.js';
import type {
  CatalogSearchQuery,
  OffersQuery,
  OperatorsQuery,
  QuoteQuery,
} from '../lib/validation/catalog.schema.js';
import {
  getQuote,
  listOffers,
  listOperators,
  searchCountries,
  searchServices,
  countryOffersBySlug,
  serviceOffersBySlug,
  catalogPages,
} from '../services/catalog.service.js';

export const listServices = asyncHandler(async (req, res) => {
  const { q, limit } = valid<CatalogSearchQuery>(req, 'query');
  res.json(await searchServices(q, limit));
});

export const listCountries = asyncHandler(async (req, res) => {
  const { q, limit } = valid<CatalogSearchQuery>(req, 'query');
  res.json(await searchCountries(q, limit));
});

export const listOperatorsForPair = asyncHandler(async (req, res) => {
  const { serviceId, countryId } = valid<OperatorsQuery>(req, 'query');
  res.json(await listOperators(serviceId, countryId));
});

export const listOffersForPair = asyncHandler(async (req, res) => {
  const { serviceId, countryId, operator } = valid<OffersQuery>(req, 'query');
  res.json(await listOffers(serviceId, countryId, operator || undefined));
});

export const quote = asyncHandler(async (req, res) => {
  const { serviceId, countryId, operator } = valid<QuoteQuery>(req, 'query');
  res.json(await getQuote(serviceId, countryId, operator || undefined));
});

/* Public catalog pages (SEO): readable slugs, one call per page. 404 = unknown slug, 503 = no fresh catalog right now. */
const pageResult = (res: import('express').Response, data: unknown) => {
  if (data === null) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
  if (data === 'unavailable') return res.status(503).json({ error: { code: 'CATALOG_UNAVAILABLE', message: 'Catalog is not ready' } });
  res.set('Cache-Control', 'public, max-age=60');
  return res.json(data);
};

export const countryOffers = asyncHandler(async (req, res) => {
  pageResult(res, await countryOffersBySlug(String(req.query.country ?? '').toLowerCase().slice(0, 64)));
});

export const serviceOffers = asyncHandler(async (req, res) => {
  pageResult(res, await serviceOffersBySlug(String(req.query.service ?? '').toLowerCase().slice(0, 64)));
});

export const pagesIndex = asyncHandler(async (_req, res) => {
  pageResult(res, await catalogPages());
});
