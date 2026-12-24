import type Stripe from 'stripe';
import { isValidObjectId } from 'mongoose';
import { isStripeError } from '../../config/stripe.js';
import { StripeEvent } from './stripeEvent.model.js';
import { fulfillCheckout, markAttemptFailed, markSessionExpired } from './payment.service.js';

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

/**
 * Apply one verified Stripe event. Every handler re-reads or re-checks state, so a
 * repeated delivery is harmless; events already handled are skipped up front.
 */
export async function handleStripeEvent(event: Stripe.Event) {
  if (await StripeEvent.exists({ eventId: event.id })) return { duplicate: true };

  try {
    return await applyEvent(event);
  } catch (error) {
    // An object Stripe no longer knows will never succeed on retry: acknowledge it.
    if (isStripeError(error) && error.code === 'resource_missing') {
      console.warn(`Stripe event ${event.id} refers to a missing object, ignoring it`);
      return { ignored: true };
    }
    // Anything else answers 500, so Stripe delivers the event again later.
    throw error;
  }
}

async function applyEvent(event: Stripe.Event) {
  let objectId: string | undefined;
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      objectId = event.data.object.id;
      // A delayed payment method completes the session before it is paid;
      // fulfillCheckout checks `payment_status` itself.
      await fulfillCheckout(objectId);
      break;
    }
    case 'checkout.session.async_payment_failed': {
      objectId = event.data.object.id;
      await markAttemptFailed({ stripeSessionId: objectId }, 'The payment could not be completed.');
      break;
    }
    case 'checkout.session.expired': {
      objectId = event.data.object.id;
      await markSessionExpired(objectId);
      break;
    }
    case 'payment_intent.payment_failed': {
      const intent = event.data.object;
      objectId = intent.id;
      const paymentId = intent.metadata?.paymentId;
      if (isValidObjectId(paymentId)) {
        const reason = intent.last_payment_error?.message ?? 'The card was declined.';
        await markAttemptFailed({ _id: paymentId }, reason, intent.id);
      }
      break;
    }
    default:
      return { ignored: true };
  }

  try {
    await StripeEvent.create({
      eventId: event.id,
      type: event.type,
      objectId,
      livemode: event.livemode,
    });
  } catch (error) {
    // Two deliveries handled at the same moment: both were safe, keep one record.
    if (!isDuplicateKey(error)) throw error;
  }
  return { handled: true };
}
