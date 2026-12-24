import type { Request, RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError.js';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
  /** Who is counted: the signed-in user, otherwise the client IP. */
  key?: (req: Request) => string;
}

/**
 * A small in-memory sliding-window limiter. Each server instance counts on its
 * own, which is enough to stop a single client from flooding a costly endpoint.
 */
export function rateLimit({ windowMs, max, message, key }: RateLimitOptions): RequestHandler {
  const hits = new Map<string, number[]>();

  return (req, res, next) => {
    const id = key?.(req) ?? (req.user ? `user:${req.user.id}` : `ip:${req.ip ?? 'unknown'}`);
    const now = Date.now();
    const recent = (hits.get(id) ?? []).filter((time) => now - time < windowMs);

    if (recent.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      throw new ApiError(429, message);
    }

    recent.push(now);
    hits.set(id, recent);

    // Forget idle clients now and then so the map can't grow without bound.
    if (hits.size > 5_000) {
      for (const [client, times] of hits) {
        if (!times.some((time) => now - time < windowMs)) hits.delete(client);
      }
    }
    next();
  };
}
