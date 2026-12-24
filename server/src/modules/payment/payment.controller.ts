import type { RequestHandler } from 'express';
import type Stripe from 'stripe';
import { env } from '../../config/env.js';
import { getStripe } from '../../config/stripe.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { idParams } from '../../utils/validation.js';
import * as paymentService from './payment.service.js';
import { checkoutSchema, listPaymentsQuery, verifyQuery } from './payment.validation.js';
import { handleStripeEvent } from './payment.webhook.js';

export const checkout: RequestHandler = async (req, res) => {
  const { requestId } = checkoutSchema.parse(req.body);
  const data = await paymentService.startCheckout(req.user!, requestId);
  sendResponse(res, {
    statusCode: data.reused ? 200 : 201,
    message: data.reused ? 'Continuing your open payment' : 'Payment page created',
    data,
  });
};

export const verify: RequestHandler = async (req, res) => {
  const { session_id } = verifyQuery.parse(req.query);
  const payment = await paymentService.verifyCheckout(req.user!, session_id);
  sendResponse(res, { message: 'Payment checked with Stripe', data: payment });
};

export const cancel: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const payment = await paymentService.cancelAttempt(req.user!, id);
  sendResponse(res, { message: 'Payment attempt closed', data: payment });
};

export const listMine: RequestHandler = async (req, res) => {
  const query = listPaymentsQuery.omit({ customer: true }).parse(req.query);
  const { payments, meta } = await paymentService.listPayments(query, { customer: req.user!._id });
  sendResponse(res, { message: 'Payments fetched', data: payments, meta });
};

export const mySummary: RequestHandler = async (req, res) => {
  const data = await paymentService.paymentSummary({ customer: req.user!._id });
  sendResponse(res, { message: 'Payment summary fetched', data });
};

export const getMine: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const payment = await paymentService.getPayment({ customer: req.user!._id }, id);
  sendResponse(res, { message: 'Payment fetched', data: payment });
};

// Admin: every customer's payments

export const list: RequestHandler = async (req, res) => {
  const query = listPaymentsQuery.parse(req.query);
  const { payments, meta } = await paymentService.listPayments(query, {});
  sendResponse(res, { message: 'Payments fetched', data: payments, meta });
};

export const summary: RequestHandler = async (_req, res) => {
  const data = await paymentService.paymentSummary({});
  sendResponse(res, { message: 'Payment summary fetched', data });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const payment = await paymentService.getPayment({}, id);
  sendResponse(res, { message: 'Payment fetched', data: payment });
};

/**
 * Stripe webhook. Mounted with a raw body parser: the signature covers the exact
 * bytes Stripe sent, so the body must not be parsed as JSON first.
 */
export const webhook: RequestHandler = async (req, res) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(503, 'Stripe webhooks are not configured on the server');
  }
  const signature = req.headers['stripe-signature'];
  if (!signature || !Buffer.isBuffer(req.body)) {
    throw ApiError.badRequest('Missing Stripe signature or body');
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw ApiError.badRequest('Invalid Stripe signature');
  }

  const result = await handleStripeEvent(event);
  res.json({ received: true, ...result });
};
