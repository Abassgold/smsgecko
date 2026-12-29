import { Router } from 'express';
import { User } from '../models/User.js';

const router = Router();

let cache: { at: number; count: number; since: string } | null = null;
const TTL_MS = 60_000;

/**
 * Public, no auth: how many accounts were created since 00:00 UTC today. One number, no user data. Cached for a
 * minute so a busy landing page cannot turn into a query per visitor.
 */
router.get('/signups-today', async (_req, res, next) => {
  try {
    const now = Date.now();
    if (!cache || now - cache.at > TTL_MS) {
      const start = new Date();
      start.setUTCHours(0, 0, 0, 0);
      cache = { at: now, count: await User.countDocuments({ createdAt: { $gte: start } }), since: start.toISOString() };
    }
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ count: cache.count, since: cache.since });
  } catch (err) {
    next(err);
  }
});

export default router;
