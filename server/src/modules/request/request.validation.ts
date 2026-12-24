import { z } from 'zod';
import { PAYMENT_STATUSES, REQUEST_STATUSES, TIME_SLOTS } from '../../constants/index.js';
import { isValidDateString } from '../../utils/date.js';
import { mobilePhone, objectId, optionalText, paginationQuery } from '../../utils/validation.js';
import { round2 } from './request.workflow.js';

/** Business rules for a pickup request. */
export const REQUEST_RULES = {
  maxCategories: 10,
  minItemWeightKg: 0.1,
  maxItemWeightKg: 1000,
  /** A pickup must be worth the trip (and above the card payment minimum). */
  minTotalWeightKg: 5,
  /** Earliest pickup day, counted from today in Bangladesh. */
  minDaysAhead: 1,
  maxDaysAhead: 30,
} as const;

export const dateOnly = z
  .string({ error: 'Date is required' })
  .refine(isValidDateString, 'Enter a valid date (YYYY-MM-DD)');

const weight = z
  .number({ error: 'Enter the estimated weight in kg' })
  .min(REQUEST_RULES.minItemWeightKg, `Weight must be at least ${REQUEST_RULES.minItemWeightKg} kg`)
  .max(REQUEST_RULES.maxItemWeightKg, `Weight must be at most ${REQUEST_RULES.maxItemWeightKg} kg`)
  .transform(round2);

const requestItem = z.object({
  category: objectId,
  estimatedWeight: weight,
  description: optionalText(500),
  image: z.url('Invalid image URL').optional(),
});

export const createRequestSchema = z
  .object({
    items: z
      .array(requestItem, { error: 'Choose at least one category' })
      .min(1, 'Choose at least one category')
      .max(REQUEST_RULES.maxCategories, `Choose at most ${REQUEST_RULES.maxCategories} categories`)
      .refine(
        (items) => new Set(items.map((item) => item.category)).size === items.length,
        'Each category can only be added once',
      ),
    pickup: z.object({
      address: z
        .string({ error: 'Pickup address is required' })
        .trim()
        .min(5, 'Pickup address must be at least 5 characters')
        .max(250, 'Pickup address must be at most 250 characters'),
      area: objectId,
      preferredDate: dateOnly,
      timeSlot: z.enum(TIME_SLOTS, { error: 'Choose a pickup time slot' }),
      instructions: optionalText(500),
    }),
    contactPhone: mobilePhone,
  })
  .refine(
    ({ items }) =>
      items.reduce((sum, item) => sum + item.estimatedWeight, 0) >= REQUEST_RULES.minTotalWeightKg,
    {
      path: ['items'],
      message: `The total estimated weight must be at least ${REQUEST_RULES.minTotalWeightKg} kg`,
    },
  );

export const cancelRequestSchema = z.object({ reason: optionalText(500) });

/** `status=APPROVED,SCHEDULED` → ['APPROVED', 'SCHEDULED'] */
const statusList = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((status) => status.trim().toUpperCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.enum(REQUEST_STATUSES, { error: 'Invalid status filter' })));

export const listRequestsQuery = paginationQuery.extend({
  status: statusList.optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES, { error: 'Invalid payment status filter' }).optional(),
  area: objectId.optional(),
  operator: objectId.optional(),
  category: objectId.optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  sortBy: z
    .enum(['createdAt', 'preferredDate', 'scheduledDate', 'estimatedFee', 'finalFee', 'requestNo'])
    .default('createdAt'),
});

// Admin actions --------------------------------------------------------------

export const assignOperatorSchema = z.object({
  operatorId: objectId,
  note: optionalText(300),
});

export const rejectRequestSchema = z.object({
  reason: z
    .string({ error: 'Please give a reason for rejecting' })
    .trim()
    .min(5, 'Reason must be at least 5 characters')
    .max(500, 'Reason must be at most 500 characters'),
});

export const adminNotesSchema = z.object({
  adminNotes: z.string().trim().max(1000, 'Notes must be at most 1000 characters'),
});

/** Operator confirms (or moves) the pickup day and window. */
export const scheduleRequestSchema = z.object({
  date: dateOnly,
  timeSlot: z.enum(TIME_SLOTS, { error: 'Choose a pickup time slot' }),
  note: optionalText(300),
});

const measuredWeight = z
  .number({ error: 'Enter the weight in kg' })
  .min(0, 'Weight cannot be negative')
  .max(REQUEST_RULES.maxItemWeightKg, `Weight must be at most ${REQUEST_RULES.maxItemWeightKg} kg`)
  .transform(round2);

/** Operator records what was actually collected. */
export const collectRequestSchema = z
  .object({
    items: z
      .array(z.object({ itemId: objectId, actualWeight: measuredWeight }), {
        error: 'Enter the actual weight for each category',
      })
      .min(1, 'Enter the actual weight for each category'),
    proofImage: z.url({ error: 'Upload a photo of the collected waste' }),
    notes: optionalText(1000),
    collectedAt: z.iso
      .datetime({ offset: true, error: 'Enter a valid collection time' })
      .optional(),
  })
  .refine(({ items }) => items.reduce((sum, item) => sum + item.actualWeight, 0) > 0, {
    path: ['items'],
    message: 'The total collected weight must be more than 0 kg',
  });

/** Operator records the recycling outcome of one category after payment. */
export const processItemSchema = z.object({
  recyclableWeight: measuredWeight,
  nonRecyclableWeight: measuredWeight,
  recyclingCenter: objectId.nullable().optional(),
  notes: optionalText(500),
});

export const itemParams = z.object({ id: objectId, itemId: objectId });

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuery>;
export type ScheduleRequestInput = z.infer<typeof scheduleRequestSchema>;
export type CollectRequestInput = z.infer<typeof collectRequestSchema>;
export type ProcessItemInput = z.infer<typeof processItemSchema>;
