import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { rateLimit } from '../src/middlewares/rateLimit.js';
import { isValidDateString, lastMonthKeys, startOfDhakaDay } from '../src/utils/date.js';
import { taka } from '../src/utils/money.js';

describe('money and dates', () => {
  it('formats taka amounts', () => {
    expect(taka(1250)).toBe('৳1,250');
    expect(taka(82.499)).toBe('৳82.5');
  });

  it('validates calendar dates strictly', () => {
    expect(isValidDateString('2026-12-25')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('25/12/2026')).toBe(false);
  });

  it('starts a day at midnight in Dhaka', () => {
    expect(startOfDhakaDay('2026-12-25').toISOString()).toBe('2026-12-24T18:00:00.000Z');
  });

  it('lists the last months oldest first, across a year boundary', () => {
    expect(lastMonthKeys(3, new Date('2027-01-15T06:00:00Z'))).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
  });
});

describe('rate limiter', () => {
  const app = express();
  app.get(
    '/limited',
    rateLimit({
      windowMs: 60_000,
      max: 2,
      message: 'Slow down',
      key: (req) => String(req.query.who),
    }),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  app.use(errorHandler);

  it('answers 429 with Retry-After once a client goes over the limit', async () => {
    await request(app).get('/limited?who=a').expect(200);
    await request(app).get('/limited?who=a').expect(200);
    const blocked = await request(app).get('/limited?who=a').expect(429);
    expect(blocked.body).toEqual({ success: false, message: 'Slow down' });
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('counts each client separately', async () => {
    await request(app).get('/limited?who=b').expect(200);
  });
});
