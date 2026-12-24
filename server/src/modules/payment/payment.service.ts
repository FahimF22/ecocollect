import type Stripe from 'stripe';
import { Types, isValidObjectId, type QueryFilter } from 'mongoose';
import { CURRENCY, type TransactionStatus } from '../../constants/index.js';
import { env } from '../../config/env.js';
import {
  fromMinorUnits,
  getStripe,
  isStripeError,
  stripeId,
  toMinorUnits,
} from '../../config/stripe.js';
import type { AuthUser } from '../../middlewares/auth.js';
import { ApiError } from '../../utils/ApiError.js';
import { taka } from '../../utils/money.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { notify, notifyAdmins } from '../notification/notification.service.js';
import { CollectionRequest, type CollectionRequestDoc } from '../request/request.model.js';
import { requestLink } from '../request/request.query.js';
import { Payment, type PaymentDoc, type PaymentDocument } from './payment.model.js';
import type { ListPaymentsQuery } from './payment.validation.js';

/** Checkout pages live 35 minutes (Stripe allows 30 minutes to 24 hours). */
const SESSION_LIFETIME_MS = 35 * 60 * 1000;
/** An open page that expires sooner than this is replaced instead of reused. */
const REUSE_MARGIN_MS = 5 * 60 * 1000;
/** Attempts whose Checkout page may still be open (a declined card can be retried). */
const OPEN_ATTEMPTS: TransactionStatus[] = ['PENDING', 'FAILED'];
/** Longest time one checkout call may hold the per-request lock. */
const CHECKOUT_LOCK_MS = 30 * 1000;

const clientUrl = () => env.CLIENT_URL[0];

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

const paymentLink = (paymentId: Types.ObjectId | string) => `/dashboard/payments?view=${paymentId}`;

// ---------------------------------------------------------------------------
// Starting a payment
// ---------------------------------------------------------------------------

/**
 * Open a Stripe Checkout page for a request that is awaiting payment. The amount
 * is always the backend's final fee. An earlier page that is still open is reused,
 * so a customer never has two live payment pages for the same request.
 */
export async function startCheckout(user: AuthUser, requestId: string) {
  const request = await CollectionRequest.findOne({ _id: requestId, customer: user._id }).lean();
  if (!request) throw ApiError.notFound('Request not found');
  assertPayable(request);

  // One checkout at a time per request, so two clicks or tabs can't open two pages.
  const lockedUntil = new Date(Date.now() + CHECKOUT_LOCK_MS);
  const locked = await CollectionRequest.updateOne(
    {
      _id: request._id,
      $or: [{ checkoutLockedUntil: null }, { checkoutLockedUntil: { $lte: new Date() } }],
    },
    { checkoutLockedUntil: lockedUntil },
    { timestamps: false },
  );
  if (locked.modifiedCount === 0) {
    throw ApiError.conflict('Your payment page is already being prepared. Please wait a moment.');
  }

  try {
    return await openCheckout(user, request);
  } finally {
    await CollectionRequest.updateOne(
      { _id: request._id, checkoutLockedUntil: lockedUntil },
      { $unset: { checkoutLockedUntil: 1 } },
      { timestamps: false },
    );
  }
}

async function openCheckout(
  user: AuthUser,
  request: CollectionRequestDoc & { _id: Types.ObjectId },
) {
  const amount = request.finalFee!;
  const stripe = getStripe();

  const earlier = await Payment.find({
    request: request._id,
    status: { $in: OPEN_ATTEMPTS },
  }).sort({ createdAt: -1 });

  for (const attempt of earlier) {
    const session = await stripe.checkout.sessions.retrieve(attempt.stripeSessionId);
    const reusable =
      session.status === 'open' &&
      attempt.status === 'PENDING' &&
      attempt.amount === amount &&
      session.expires_at * 1000 - Date.now() > REUSE_MARGIN_MS;

    if (reusable && session.url) {
      return { paymentId: attempt._id, url: session.url, reused: true };
    }
    await closeAttempt(attempt, session, 'Replaced by a new payment attempt');
  }

  // Closing an old page may have revealed that it was paid in the meantime.
  const latest = await CollectionRequest.findById(request._id).lean();
  if (!latest) throw ApiError.notFound('Request not found');
  assertPayable(latest);

  const paymentId = new Types.ObjectId();
  const metadata = {
    paymentId: String(paymentId),
    requestId: String(request._id),
    requestNo: request.requestNo,
    customerId: String(user._id),
  };
  const categories = request.items.map((item) => item.categoryName).join(', ');

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        submit_type: 'pay',
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: toMinorUnits(amount),
              product_data: {
                name: `Waste collection ${request.requestNo}`,
                description: `${request.totalActualWeight ?? 0} kg collected: ${categories}`.slice(
                  0,
                  300,
                ),
              },
            },
          },
        ],
        customer_email: request.customerSnapshot?.email,
        client_reference_id: String(request._id),
        metadata,
        payment_intent_data: { metadata, description: `EcoCollect ${request.requestNo}` },
        success_url: `${clientUrl()}/dashboard/payments/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${clientUrl()}/dashboard/requests/${request._id}?payment=cancelled&attempt=${paymentId}`,
        expires_at: Math.floor((Date.now() + SESSION_LIFETIME_MS) / 1000),
      },
      { idempotencyKey: `checkout-${paymentId}` },
    );
  } catch (error) {
    if (isStripeError(error) && error.code === 'amount_too_small') {
      throw ApiError.badRequest(
        `${taka(amount)} is below the smallest amount our card processor can charge. Please contact support to settle this request.`,
      );
    }
    if (isStripeError(error)) {
      console.error('Stripe Checkout Session could not be created:', error.message);
      throw new ApiError(
        502,
        'The payment gateway is not responding right now. Please try again in a moment.',
      );
    }
    throw error;
  }

  await Payment.create({
    _id: paymentId,
    request: request._id,
    requestNo: request.requestNo,
    customer: user._id,
    amount,
    currency: CURRENCY,
    stripeSessionId: session.id,
    checkoutUrl: session.url,
    expiresAt: new Date(session.expires_at * 1000),
    status: 'PENDING',
  });
  await CollectionRequest.updateOne(
    { _id: request._id, paymentStatus: { $ne: 'PAID' } },
    { paymentStatus: 'PENDING' },
  );

  return { paymentId, url: session.url!, reused: false };
}

function assertPayable(request: {
  status: string;
  paymentStatus: string;
  finalFee?: number | null;
}) {
  if (request.paymentStatus === 'PAID' || ['PAID', 'COMPLETED'].includes(request.status)) {
    throw ApiError.conflict('This request is already paid');
  }
  if (request.status !== 'AWAITING_PAYMENT') {
    throw ApiError.conflict('This request is not ready for payment yet');
  }
  if (!request.finalFee || request.finalFee <= 0) {
    throw ApiError.conflict('There is nothing to pay for this request');
  }
}

/**
 * Close an earlier attempt's Checkout page. If Stripe says it was completed after
 * all, the payment is recorded instead.
 */
async function closeAttempt(
  attempt: PaymentDocument,
  session: Stripe.Checkout.Session,
  reason: string,
  status: 'EXPIRED' | 'CANCELLED' = 'EXPIRED',
) {
  let current = session;
  if (current.status === 'open') {
    try {
      current = await getStripe().checkout.sessions.expire(current.id);
    } catch {
      // Completed or expired a moment ago: read what actually happened.
      current = await getStripe().checkout.sessions.retrieve(current.id);
    }
  }

  if (current.status === 'complete') {
    await fulfillCheckout(current.id);
    return;
  }

  // A declined attempt keeps its FAILED status and reason; an untouched one is closed.
  await Payment.updateOne(
    { _id: attempt._id, status: 'PENDING' },
    { status, failureReason: reason },
  );
  await refreshRequestPaymentStatus(attempt.request);
}

// ---------------------------------------------------------------------------
// Recording the result (shared by the webhook and the success-page check)
// ---------------------------------------------------------------------------

/**
 * Record a Checkout Session as paid, at most once. The session is always read
 * again from Stripe: neither the browser nor the webhook payload is trusted on its
 * own. Safe to call any number of times and from several places at once.
 */
export async function fulfillCheckout(sessionId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['payment_intent.latest_charge'],
  });
  if (session.payment_status !== 'paid') return null;

  const payment =
    (await Payment.findOne({ stripeSessionId: session.id })) ?? (await recoverAttempt(session));
  if (!payment) {
    console.warn(`Paid Checkout Session ${session.id} does not belong to EcoCollect, ignoring it`);
    return null;
  }
  if (payment.status === 'PAID' || payment.status === 'REFUNDED') return payment;

  const intent = session.payment_intent as Stripe.PaymentIntent | null;
  const charge = (intent?.latest_charge ?? null) as Stripe.Charge | null;
  const transactionId = stripeId(session.payment_intent);

  // The amount Stripe charged must match both the attempt and the request's final fee.
  const request = await CollectionRequest.findById(payment.request)
    .select('requestNo finalFee customer customerSnapshot operator')
    .lean();
  const expected = toMinorUnits(payment.amount);
  if (
    !request ||
    session.amount_total !== expected ||
    toMinorUnits(request.finalFee ?? 0) !== expected ||
    session.currency !== payment.currency
  ) {
    const charged = fromMinorUnits(session.amount_total ?? 0);
    await Payment.updateOne(
      { _id: payment._id },
      {
        transactionId,
        failureReason: `Amount check failed: Stripe charged ${taka(charged)}, expected ${taka(payment.amount)}. Needs review.`,
      },
    );
    await notifyAdmins({
      type: 'PAYMENT',
      title: 'Payment needs review',
      message: `A payment for ${payment.requestNo} did not match the final fee and was not applied.`,
      link: requestLink.admin(payment.request),
    });
    return payment;
  }

  const card = charge?.payment_method_details?.card;
  const chargeDetails: ChargeDetails = {
    transactionId,
    receiptUrl: charge?.receipt_url ?? undefined,
    method: charge?.payment_method_details?.type ?? 'card',
    cardBrand: card?.brand ?? undefined,
    cardLast4: card?.last4 ?? undefined,
  };
  let paid: PaymentDocument | null;
  try {
    paid = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $nin: ['PAID', 'REFUNDED'] } },
      {
        $set: {
          ...chargeDetails,
          status: 'PAID',
          paidAt: charge?.created ? new Date(charge.created * 1000) : new Date(),
        },
        $unset: { failureReason: 1 },
      },
      { new: true },
    );
  } catch (error) {
    // The partial unique index refused a second PAID payment for this request.
    if (isDuplicateKey(error)) return refundDuplicate(payment, chargeDetails);
    throw error;
  }

  // Someone else (webhook or success page) recorded it a moment earlier.
  if (!paid) return Payment.findById(payment._id);

  await markRequestPaid(paid, request);
  await closeOtherAttempts(paid);
  return paid;
}

/** What Stripe tells us about a successful charge. */
interface ChargeDetails {
  transactionId?: string;
  receiptUrl?: string;
  method: string;
  cardBrand?: string;
  cardLast4?: string;
}

/** Re-create a missing attempt from the session's metadata (e.g. after a crash). */
async function recoverAttempt(session: Stripe.Checkout.Session) {
  const { paymentId, requestId } = session.metadata ?? {};
  if (!isValidObjectId(paymentId) || !isValidObjectId(requestId)) return null;

  const request = await CollectionRequest.findById(requestId).select('requestNo customer').lean();
  if (!request) return null;

  try {
    return await Payment.create({
      _id: paymentId,
      request: request._id,
      requestNo: request.requestNo,
      customer: request.customer,
      amount: fromMinorUnits(session.amount_total ?? 0),
      currency: session.currency ?? CURRENCY,
      stripeSessionId: session.id,
      status: 'PENDING',
    });
  } catch (error) {
    if (isDuplicateKey(error)) return Payment.findOne({ stripeSessionId: session.id });
    throw error;
  }
}

async function markRequestPaid(
  payment: PaymentDocument,
  request: {
    requestNo: string;
    customer: Types.ObjectId;
    operator?: Types.ObjectId | null;
    customerSnapshot?: { name: string } | null;
  },
) {
  const at = payment.paidAt ?? new Date();
  const updated = await CollectionRequest.findOneAndUpdate(
    { _id: payment.request, status: 'AWAITING_PAYMENT' },
    {
      $set: { status: 'PAID', paymentStatus: 'PAID', paidAt: at },
      $push: {
        timeline: {
          status: 'PAID',
          note: `Payment of ${taka(payment.amount)} verified with Stripe (${payment.transactionId})`,
          byRole: 'system',
          at,
        },
      },
      // Bump the version so a concurrent save of an older copy fails instead of overwriting.
      $inc: { __v: 1 },
    },
    { new: true },
  ).lean();

  if (!updated) {
    // Already moved on; only make sure the payment status is right.
    await CollectionRequest.updateOne({ _id: payment.request }, { paymentStatus: 'PAID' });
    return;
  }

  await Promise.all([
    notify(request.customer, {
      type: 'PAYMENT',
      title: 'Payment successful',
      message: `We received ${taka(payment.amount)} for ${request.requestNo}. Thank you! Your waste is now being processed for recycling.`,
      link: requestLink.customer(payment.request),
    }),
    notify(request.operator, {
      type: 'PAYMENT',
      title: 'Payment received',
      message: `${request.requestNo} is paid. Record the recycling details to complete it.`,
      link: requestLink.operator(payment.request),
    }),
    notifyAdmins({
      type: 'PAYMENT',
      title: 'Payment received',
      message: `${request.customerSnapshot?.name ?? 'A customer'} paid ${taka(payment.amount)} for ${request.requestNo}.`,
      link: requestLink.admin(payment.request),
    }),
  ]);
}

/** Once a request is paid, no other Checkout page for it may stay open. */
async function closeOtherAttempts(paid: PaymentDocument) {
  const others = await Payment.find({
    request: paid.request,
    _id: { $ne: paid._id },
    status: { $in: OPEN_ATTEMPTS },
  });
  for (const attempt of others) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(attempt.stripeSessionId);
      await closeAttempt(attempt, session, 'Closed because the request was already paid');
    } catch (error) {
      console.error(`Could not close payment attempt ${attempt._id}:`, error);
    }
  }
}

/** A second successful payment for an already paid request is refunded automatically. */
async function refundDuplicate(payment: PaymentDocument, details: ChargeDetails) {
  const { transactionId } = details;
  let refundId: string | undefined;
  try {
    if (!transactionId) throw new Error('No PaymentIntent on the session');
    const refund = await getStripe().refunds.create(
      {
        payment_intent: transactionId,
        reason: 'duplicate',
        metadata: { paymentId: String(payment._id) },
      },
      { idempotencyKey: `refund-${payment._id}` },
    );
    refundId = refund.id;
  } catch (error) {
    console.error(`Refund of duplicate payment ${payment._id} failed:`, error);
    await Payment.updateOne(
      { _id: payment._id },
      { ...details, failureReason: 'Duplicate payment: automatic refund failed, needs review.' },
    );
    await notifyAdmins({
      type: 'PAYMENT',
      title: 'Duplicate payment needs a refund',
      message: `${payment.requestNo} was paid twice and the automatic refund failed. Refund ${transactionId} in Stripe.`,
      link: requestLink.admin(payment.request),
    });
    return Payment.findById(payment._id);
  }

  const refunded = await Payment.findOneAndUpdate(
    { _id: payment._id },
    {
      ...details,
      status: 'REFUNDED',
      refundId,
      refundedAt: new Date(),
      failureReason: 'This request was already paid, so this second payment was refunded.',
    },
    { new: true },
  );
  await Promise.all([
    notify(payment.customer, {
      type: 'PAYMENT',
      title: 'Duplicate payment refunded',
      message: `${payment.requestNo} was already paid, so your second payment of ${taka(payment.amount)} is being refunded to your card.`,
      link: paymentLink(payment._id),
    }),
    notifyAdmins({
      type: 'PAYMENT',
      title: 'Duplicate payment refunded',
      message: `A second payment for ${payment.requestNo} was refunded automatically (${refundId}).`,
      link: requestLink.admin(payment.request),
    }),
  ]);
  return refunded;
}

/** Stripe closed the page without a payment (it timed out). */
export async function markSessionExpired(sessionId: string) {
  const payment = await Payment.findOneAndUpdate(
    { stripeSessionId: sessionId, status: 'PENDING' },
    { status: 'EXPIRED', failureReason: 'The payment page expired before payment' },
    { new: true },
  );
  if (payment) await refreshRequestPaymentStatus(payment.request);
  return payment;
}

/** A card was declined or a delayed payment method failed. The customer may retry. */
export async function markAttemptFailed(
  filter: { stripeSessionId: string } | { _id: string },
  reason: string,
  transactionId?: string,
) {
  const payment = await Payment.findOneAndUpdate(
    { ...filter, status: 'PENDING' },
    { status: 'FAILED', failureReason: reason, ...(transactionId && { transactionId }) },
    { new: true },
  );
  if (!payment) return null;

  await refreshRequestPaymentStatus(payment.request);
  await notify(payment.customer, {
    type: 'PAYMENT',
    title: 'Payment failed',
    message: `Your payment of ${taka(payment.amount)} for ${payment.requestNo} did not go through: ${reason} You can try again.`,
    link: requestLink.customer(payment.request),
  });
  return payment;
}

/**
 * The request's payment status follows its attempts: PENDING while a page is open,
 * FAILED if the latest attempt was declined, otherwise UNPAID. PAID never changes.
 */
async function refreshRequestPaymentStatus(requestId: Types.ObjectId) {
  const [pending, latest] = await Promise.all([
    Payment.exists({ request: requestId, status: 'PENDING' }),
    Payment.findOne({ request: requestId }).sort({ createdAt: -1 }).select('status').lean(),
  ]);
  const paymentStatus = pending ? 'PENDING' : latest?.status === 'FAILED' ? 'FAILED' : 'UNPAID';
  await CollectionRequest.updateOne(
    { _id: requestId, paymentStatus: { $ne: 'PAID' } },
    { paymentStatus },
  );
}

// ---------------------------------------------------------------------------
// Customer actions after returning from Stripe
// ---------------------------------------------------------------------------

/**
 * Called by the success page. It never trusts the redirect: it asks Stripe for the
 * session and records the payment only if Stripe says it is paid. This also covers
 * a webhook that is late or missing.
 */
export async function verifyCheckout(user: AuthUser, sessionId: string) {
  const payment = await Payment.findOne({ stripeSessionId: sessionId, customer: user._id });
  if (!payment) throw ApiError.notFound('Payment not found');

  if (OPEN_ATTEMPTS.includes(payment.status)) {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status === 'paid') await fulfillCheckout(sessionId);
    else if (session.status === 'expired') await markSessionExpired(sessionId);
  }

  return getPayment({ customer: user._id }, String(payment._id));
}

/** The customer left the Checkout page with "back": close it so it can't be paid later. */
export async function cancelAttempt(user: AuthUser, paymentId: string) {
  const payment = await Payment.findOne({ _id: paymentId, customer: user._id });
  if (!payment) throw ApiError.notFound('Payment not found');

  if (OPEN_ATTEMPTS.includes(payment.status)) {
    const session = await getStripe().checkout.sessions.retrieve(payment.stripeSessionId);
    await closeAttempt(payment, session, 'Cancelled by the customer', 'CANCELLED');
  }

  return getPayment({ customer: user._id }, paymentId);
}

// ---------------------------------------------------------------------------
// Payment history
// ---------------------------------------------------------------------------

const LIST_FIELDS =
  'request requestNo customer amount currency method cardBrand cardLast4 transactionId status paidAt refundedAt failureReason receiptUrl createdAt';

const SORT_FIELDS: Record<ListPaymentsQuery['sortBy'], string> = {
  createdAt: 'createdAt',
  amount: 'amount',
  paidAt: 'paidAt',
};

/** Payment attempts, newest first; `scope` limits customers to their own. */
export async function listPayments(query: ListPaymentsQuery, scope: QueryFilter<PaymentDoc>) {
  const { page, limit, search, status, sortBy, sortOrder, customer } = query;
  const filter: QueryFilter<PaymentDoc> = {};
  if (status) filter.status = status;
  if (customer) filter.customer = new Types.ObjectId(customer);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ requestNo: pattern }, { transactionId: pattern }];
  }
  Object.assign(filter, scope);

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .select(LIST_FIELDS)
      .populate('customer', 'name email')
      .sort({ [SORT_FIELDS[sortBy]]: sortOrder === 'asc' ? 1 : -1, _id: -1 })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);
  return { payments, meta: paginationMeta(total, page, limit) };
}

/** Count of attempts per status and the total actually paid, within a scope. */
export async function paymentSummary(scope: QueryFilter<PaymentDoc>) {
  const rows = await Payment.aggregate<{ _id: TransactionStatus; count: number; amount: number }>([
    { $match: scope },
    { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
  ]);
  const counts: Partial<Record<TransactionStatus | 'ALL', number>> = { ALL: 0 };
  let totalPaid = 0;
  for (const row of rows) {
    counts[row._id] = row.count;
    counts.ALL! += row.count;
    if (row._id === 'PAID') totalPaid = row.amount;
  }
  return { counts, totalPaid: Math.round(totalPaid * 100) / 100 };
}

/** One attempt with the request it pays for (for the View Details dialog). */
export async function getPayment(scope: QueryFilter<PaymentDoc>, id: string) {
  const payment = await Payment.findOne({ _id: id, ...scope })
    .select('-checkoutUrl -__v')
    .populate('customer', 'name email phone')
    .populate({
      path: 'request',
      select:
        'requestNo status paymentStatus finalFee totalActualWeight items.categoryName items.unitPrice items.actualWeight pickup.areaName pickup.address collectionDetails.collectedAt operator',
      populate: { path: 'operator', select: 'name phone' },
    })
    .lean();
  if (!payment) throw ApiError.notFound('Payment not found');
  return payment;
}
