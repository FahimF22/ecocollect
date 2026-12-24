import { z } from 'zod';
import { TRANSACTION_STATUSES } from '../../constants/index.js';
import { objectId, paginationQuery } from '../../utils/validation.js';

export const checkoutSchema = z.object({ requestId: objectId });

/** `{CHECKOUT_SESSION_ID}` from the success URL, e.g. `cs_test_a1B2…`. */
export const verifyQuery = z.object({
  session_id: z
    .string({ error: 'session_id is required' })
    .trim()
    .max(255)
    .regex(/^cs_(test|live)_[A-Za-z0-9]+$/, 'Invalid checkout session id'),
});

export const listPaymentsQuery = paginationQuery.extend({
  status: z.enum(TRANSACTION_STATUSES).optional(),
  sortBy: z.enum(['createdAt', 'amount', 'paidAt']).default('createdAt'),
  /** Admin only: one customer's payments. */
  customer: objectId.optional(),
});

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuery>;
