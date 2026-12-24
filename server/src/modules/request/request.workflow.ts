import { randomInt } from 'node:crypto';
import type { Types } from 'mongoose';
import type { RequestStatus, Role } from '../../constants/index.js';
import { ApiError } from '../../utils/ApiError.js';
import type { CollectionRequestDocument } from './request.model.js';

/**
 * The only allowed moves of the collection workflow:
 * REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED,
 * plus REJECTED and CANCELLED before collection.
 */
export const TRANSITIONS: Readonly<Record<RequestStatus, readonly RequestStatus[]>> = {
  REQUESTED: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['SCHEDULED', 'REJECTED', 'CANCELLED'],
  SCHEDULED: ['COLLECTED', 'REJECTED', 'CANCELLED'],
  COLLECTED: ['AWAITING_PAYMENT'],
  AWAITING_PAYMENT: ['PAID'],
  PAID: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const STATUS_LABELS: Readonly<Record<RequestStatus, string>> = {
  REQUESTED: 'Requested',
  APPROVED: 'Approved',
  SCHEDULED: 'Scheduled',
  COLLECTED: 'Collected',
  AWAITING_PAYMENT: 'Awaiting payment',
  PAID: 'Paid',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

/** A customer may cancel, and an admin may reject or reassign, only before collection. */
export const PRE_COLLECTION_STATUSES: readonly RequestStatus[] = [
  'REQUESTED',
  'APPROVED',
  'SCHEDULED',
];
export const REASSIGNABLE_STATUSES: readonly RequestStatus[] = ['APPROVED', 'SCHEDULED'];

export const canTransition = (from: RequestStatus, to: RequestStatus) =>
  TRANSITIONS[from].includes(to);

export function assertTransition(from: RequestStatus, to: RequestStatus) {
  if (from === to) {
    throw ApiError.conflict(`This request is already ${STATUS_LABELS[from].toLowerCase()}`);
  }
  if (!canTransition(from, to)) {
    throw ApiError.conflict(
      `A request that is ${STATUS_LABELS[from].toLowerCase()} cannot be moved to ${STATUS_LABELS[to].toLowerCase()}`,
    );
  }
}

export interface WorkflowActor {
  id?: Types.ObjectId | string;
  role: Role | 'system';
}

/** Change the status after checking the move is allowed, and record it in the timeline. */
export function moveTo(
  request: CollectionRequestDocument,
  to: RequestStatus,
  actor: WorkflowActor,
  note?: string,
) {
  assertTransition(request.status, to);

  const now = new Date();
  request.status = to;
  request.timeline.push({ status: to, note, by: actor.id, byRole: actor.role, at: now });

  if (to === 'APPROVED') request.approvedAt = now;
  if (to === 'AWAITING_PAYMENT') request.billedAt = now;
  if (to === 'PAID') request.paidAt = now;
  if (to === 'COMPLETED') request.completedAt = now;
}

/** Round to 2 decimals (poisha) to avoid floating-point drift in fees and weights. */
export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Sum(weight × saved unit price) for the given weight field. */
export function calculateFee(
  items: ReadonlyArray<{
    unitPrice: number;
    estimatedWeight: number;
    actualWeight?: number | null;
  }>,
  weight: 'estimatedWeight' | 'actualWeight',
) {
  return round2(items.reduce((sum, item) => sum + (item[weight] ?? 0) * item.unitPrice, 0));
}

const REQUEST_NO_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I

/** Human-friendly unique number, e.g. `EC-261225-K7Q2M` (date in Bangladesh time). */
export function generateRequestNo(date = new Date()) {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .split('-');

  let suffix = '';
  for (let i = 0; i < 5; i++) suffix += REQUEST_NO_ALPHABET[randomInt(REQUEST_NO_ALPHABET.length)];

  return `EC-${year}${month}${day}-${suffix}`;
}
