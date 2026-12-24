/** Exactly three roles. Public registration always creates customers. */
export const ROLES = ['admin', 'operator', 'customer'] as const;
export type Role = (typeof ROLES)[number];

/** Collection workflow. Payment progress is tracked separately in PAYMENT_STATUSES. */
export const REQUEST_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Status of a single payment attempt (one request can have several attempts).
 * REFUNDED is only used for an accidental second payment of an already paid request.
 */
export const TRANSACTION_STATUSES = [
  'PENDING',
  'PAID',
  'FAILED',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/** Recycling processing status of one category inside a request. */
export const PROCESSING_STATUSES = ['PENDING', 'PROCESSED'] as const;
export type ProcessingStatus = (typeof PROCESSING_STATUSES)[number];

/** Pickup time windows offered to customers and operators. */
export const TIME_SLOTS = [
  '08:00 - 10:00',
  '10:00 - 12:00',
  '12:00 - 14:00',
  '14:00 - 16:00',
  '16:00 - 18:00',
] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export const NOTIFICATION_TYPES = ['REQUEST', 'PAYMENT', 'RECYCLING', 'ACCOUNT', 'SYSTEM'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** All money is handled in Bangladeshi Taka. */
export const CURRENCY = 'bdt';
