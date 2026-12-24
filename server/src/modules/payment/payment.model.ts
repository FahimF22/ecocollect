import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { CURRENCY, TRANSACTION_STATUSES } from '../../constants/index.js';

/** One payment attempt for a request. Retries create new attempts. */
const paymentSchema = new Schema(
  {
    request: {
      type: Schema.Types.ObjectId,
      ref: 'CollectionRequest',
      required: true,
      index: true,
    },
    requestNo: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    /** Amount in BDT, copied from the request's final fee when checkout starts. */
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: CURRENCY },
    provider: { type: String, default: 'stripe' },
    method: { type: String, default: 'card' },

    stripeSessionId: { type: String, required: true, unique: true },
    /** Hosted Checkout page, reused while the session is still open. */
    checkoutUrl: { type: String },
    expiresAt: { type: Date },
    /** Stripe PaymentIntent id, shown to users as the transaction id. */
    transactionId: { type: String, index: true },

    status: { type: String, enum: TRANSACTION_STATUSES, default: 'PENDING', index: true },
    paidAt: { type: Date },
    failureReason: { type: String },
    receiptUrl: { type: String },
    cardBrand: { type: String },
    cardLast4: { type: String },

    // Set only when a duplicate payment for an already paid request was refunded
    refundId: { type: String },
    refundedAt: { type: Date },
  },
  { timestamps: true },
);

// Never more than one successful payment per request, enforced by the database.
paymentSchema.index(
  { request: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'PAID' },
    name: 'one_paid_payment_per_request',
  },
);

// A customer's payment history, newest first.
paymentSchema.index({ customer: 1, createdAt: -1 });

export type PaymentDoc = InferSchemaType<typeof paymentSchema>;
export type PaymentDocument = HydratedDocument<PaymentDoc>;

export const Payment = model('Payment', paymentSchema);
