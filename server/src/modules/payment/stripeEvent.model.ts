import { Schema, model } from 'mongoose';

/**
 * Stripe webhook events that were handled. Stripe may deliver the same event more
 * than once, so an event id seen here is acknowledged without being processed again.
 */
const stripeEventSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    /** The Checkout Session or PaymentIntent the event was about. */
    objectId: { type: String },
    livemode: { type: Boolean, default: false },
    processedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

// Keep the log for 90 days; older events are never re-delivered by Stripe.
stripeEventSchema.index({ processedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const StripeEvent = model('StripeEvent', stripeEventSchema);
