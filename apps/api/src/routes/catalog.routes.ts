import { Router } from 'express';
import { validate } from '../middleware/validation.js';
import {
  catalogSearchQuery,
  offersQuery,
  operatorsQuery,
  quoteQuery,
} from '../lib/validation/catalog.schema.js';
import {
  listCountries,
  listOffersForPair,
  listOperatorsForPair,
  listServices,
  quote,
  countryOffers,
  serviceOffers,
  pagesIndex,
} from '../controllers/catalog.controller.js';

const router = Router();

router.get('/services', validate(catalogSearchQuery, 'query'), listServices);
router.get('/countries', validate(catalogSearchQuery, 'query'), listCountries);
router.get('/operators', validate(operatorsQuery, 'query'), listOperatorsForPair);
router.get('/offers', validate(offersQuery, 'query'), listOffersForPair);
// Public pages for search engines (no auth): one call per country or service page, and the index for the sitemap.
router.get('/country-offers', countryOffers);
router.get('/service-offers', serviceOffers);
router.get('/pages', pagesIndex);
router.get('/quote', validate(quoteQuery, 'query'), quote);

export default router;
