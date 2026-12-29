import express, { type Application, type ErrorRequestHandler, type RequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { classifyError } from './lib/errors.js';
import { attachUser } from './middleware/auth.js';
import authRoutes from './routes/auth.routes.js';
import apiKeyRoutes from './routes/apikeys.routes.js';
import v2Routes from './routes/v2.routes.js';
import activateRoutes from './routes/activate.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import statsRoutes from './routes/stats.routes.js';
import orderRoutes from './routes/orders.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import depositRoutes from './routes/deposits.routes.js';
import webhookRoutes from './routes/webhooks.routes.js';
import webhookConfigRoutes from './routes/webhook.routes.js';
import affiliateRoutes from './routes/affiliate.routes.js';
import notificationRoutes from './routes/notifications.routes.js';
import pushRoutes from './routes/push.routes.js';
import adminRoutes from './routes/admin/index.js';
import unsubscribeRoutes from './routes/unsubscribe.routes.js';
import sesNotificationRoutes from './routes/sesNotifications.routes.js';

export interface BuildAppOptions {
  /** Disable HTTP request logging (used by tests). */
  logger?: boolean;
}

export async function buildApp(opts: BuildAppOptions = {}): Promise<Application> {
  const app = express();

  // Trust exactly one hop (the reverse proxy in front of this API — nginx,
  // Render, Fly, etc.), not `true`, which would trust a client-supplied
  // X-Forwarded-For header unconditionally and let anyone spoof their way
  // past every IP-based rate limiter in the app.
  app.set('trust proxy', 1);
  app.set('query parser', 'simple');
  app.disable('x-powered-by');

  if (opts.logger !== false) {
    app.use(pinoHttp({ logger }));
  }

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(cookieParser());
  app.use(
    express.json({
      // Stripe webhook signature verification needs the exact raw bytes, not
      // a re-serialized copy of the parsed body — stash them here once, for
      // every request, rather than special-casing the route's body parser.
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60_000,
      // Effectively off under test so the suite can register many accounts.
      max: env.NODE_ENV === 'test' ? 100_000 : 300,
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => req.path === '/health',
      // express-rate-limit's own default handler sends plain text and never
      // reaches errorHandler/classifyError below — match their JSON shape here
      // by hand so 429 isn't the one response in the whole API that isn't JSON.
      handler: (req, res) => {
        // The SMS-Activate-compatible text API answers in plain tokens, like every other response on it.
        if (req.path === '/stubs/handler_api.php' || req.path === '/api/handler_api') {
          res.status(429).type('text/plain').send('RATE_LIMITED');
          return;
        }
        const body = { code: 'RATE_LIMITED', message: 'Too many requests' };
        res.status(429).json(req.path.startsWith('/api/v2') ? { success: false, error: body } : { error: body });
      },
    }),
  );
  app.use(attachUser);

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'smsgecko-api', ts: new Date().toISOString() });
  });

  app.use('/api/v1/auth', authRoutes);
  // Public, no auth — a one-click unsubscribe link clicked from an email
  // client, never a logged-in dashboard request.
  app.use('/api/v1/unsubscribe', unsubscribeRoutes);
  // Public, no auth — Amazon SNS posting SES bounce/complaint notifications,
  // authenticated by message signature instead of a session.
  app.use('/api/v1/ses/notifications', sesNotificationRoutes);
  // Before depositRoutes — that router has an unpathed requireVerified that would
  // otherwise 401 any /api/v1/* path falling through it.
  app.use('/api/v1/webhooks', webhookRoutes);
  app.use('/api/v1/catalog', catalogRoutes);
  // Public, no auth: one aggregate number for the landing page.
  app.use('/api/v1/stats', statsRoutes);
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1', walletRoutes);
  app.use('/api/v1', depositRoutes);
  app.use('/api/v1/affiliate', affiliateRoutes);
  app.use('/api/v1/api-keys', apiKeyRoutes);
  app.use('/api/v1/webhook', webhookConfigRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/push', pushRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v2', v2Routes);
  // SMS-Activate-compatible text API (/api/handler_api, /stubs/handler_api.php).
  app.use(activateRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` },
  });
};

const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  const classified = classifyError(error);
  if (classified) return res.status(classified.status).json({ error: classified.body });

  (req.log ?? logger).error({ err: error }, 'unhandled error');
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
};
