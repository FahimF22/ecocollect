import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isProduction } from './config/env.js';
import './models.js';
import routes from './routes/index.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { ensureDb } from './middlewares/ensureDb.js';
import { webhook as stripeWebhook } from './modules/payment/payment.controller.js';

const app = express();

// Behind Vercel's proxy: read the client IP from X-Forwarded-For (used by rate limits).
if (isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);
if (env.NODE_ENV !== 'test') app.use(morgan(isProduction ? 'combined' : 'dev'));

// Stripe signs the raw request body, so the webhook reads it before express.json() parses it.
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  ensureDb,
  stripeWebhook,
);

app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'EcoCollect API is running' });
});

app.use('/api', routes);

// Must stay last: unknown routes, then the global error handler
app.use(notFound);
app.use(errorHandler);

export default app;
