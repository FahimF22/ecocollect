import Stripe from 'stripe';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

// No database in these tests: routes that need one are reached only up to the
// point where they would query it (validation, authentication, signatures).
vi.mock('../src/config/db.js', () => ({
  connectDB: vi.fn(async () => undefined),
  disconnectDB: vi.fn(async () => undefined),
  getDbStatus: () => 'disconnected',
}));

const { default: app } = await import('../src/app.js');

describe('API basics', () => {
  it('says hello at the root', async () => {
    const res = await request(app).get('/').expect(200);
    expect(res.body.success).toBe(true);
  });

  it('reports an unhealthy database on the health check', async () => {
    const res = await request(app).get('/api/health').expect(503);
    expect(res.body).toMatchObject({ success: false, data: { database: 'disconnected' } });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const res = await request(app).get('/no-such-route').expect(404);
    expect(res.body.success).toBe(false);
  });

  it('rejects malformed JSON with a 400', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Content-Type', 'application/json')
      .send('{"messages": [')
      .expect(400);
    expect(res.body.message).toBe('Request body is not valid JSON');
  });
});

describe('authentication and roles', () => {
  it.each([
    ['get', '/api/requests'],
    ['post', '/api/requests'],
    ['get', '/api/operator/requests'],
    ['get', '/api/admin/dashboard'],
    ['post', '/api/payments/checkout'],
    ['get', '/api/notifications'],
  ] as const)('%s %s needs a signed-in user', async (method, path) => {
    const res = await request(app)[method](path).expect(401);
    expect(res.body).toEqual({ success: false, message: 'Authentication required' });
  });

  it('rejects a malformed token', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
    expect(res.body.message).toBe('Invalid authentication token');
  });
});

describe('assistant endpoint', () => {
  it('validates the conversation before calling the AI', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .send({ messages: [{ role: 'assistant', content: 'Hi' }] })
      .expect(400);
    expect(res.body.errors).toEqual([
      { field: 'messages', message: 'The last message must be yours' },
    ]);
  });
});

describe('Stripe webhook', () => {
  const payload = JSON.stringify({ id: 'evt_test', object: 'event', type: 'ping' });

  it('refuses events without a signature', async () => {
    await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(payload)
      .expect(400);
  });

  it('refuses events signed with the wrong secret', async () => {
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: 'whsec_someone_else',
    });
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('Stripe-Signature', signature)
      .send(payload)
      .expect(400);
    expect(res.body.success).toBe(false);
  });
});
