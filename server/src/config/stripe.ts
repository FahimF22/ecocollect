import Stripe from 'stripe';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

export const isStripeConfigured = Boolean(env.STRIPE_SECRET_KEY);

let client: Stripe | undefined;

/** The Stripe client, created on first use so the server still starts without a key. */
export function getStripe() {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, 'Online payments are not configured on the server');
  }
  client ??= new Stripe(env.STRIPE_SECRET_KEY, {
    maxNetworkRetries: 2,
    timeout: 20_000,
    appInfo: { name: 'EcoCollect' },
  });
  return client;
}

/** Stripe amounts are in the smallest unit (poisha for BDT). */
export const toMinorUnits = (amount: number) => Math.round(amount * 100);
export const fromMinorUnits = (amount: number) => amount / 100;

/** Pick the id out of a field that may or may not be expanded. */
export const stripeId = (value: string | { id: string } | null | undefined) =>
  typeof value === 'string' ? value : (value?.id ?? undefined);

export const isStripeError = (error: unknown): error is Stripe.errors.StripeError =>
  error instanceof Stripe.errors.StripeError;
