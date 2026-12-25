import type { Types } from 'mongoose';
import { isOwnImageUrl } from '../../config/cloudinary.js';
import type { AuthUser } from '../../middlewares/auth.js';
import { ApiError } from '../../utils/ApiError.js';
import { taka } from '../../utils/money.js';
import { categoryBreakdown, recyclingBreakdown } from '../stats/stats.admin.service.js';
import {
  dhakaDateFromToday,
  formatDhakaDate,
  lastMonthKeys,
  startOfDhakaDay,
} from '../../utils/date.js';
import { notify, notifyAdmins } from '../notification/notification.service.js';
import { Payment } from '../payment/payment.model.js';
import { RecyclingCenter } from '../recyclingCenter/recyclingCenter.model.js';
import { CollectionRequest } from './request.model.js';
import { countByStatus, findRequests, requestLink } from './request.query.js';
import {
  REQUEST_RULES,
  type CollectRequestInput,
  type ListRequestsQuery,
  type ProcessItemInput,
  type ScheduleRequestInput,
} from './request.validation.js';
import { assertTransition, calculateFee, moveTo, round2 } from './request.workflow.js';

const fieldError = (field: string, message: string) =>
  ApiError.badRequest('Validation failed', [{ field, message }]);

const kg = (value: number) => `${round2(value)} kg`;

/** Operators only ever see requests currently assigned to them. */
const assignedTo = (operatorId: Types.ObjectId) => ({ operator: operatorId });

async function findAssigned(operatorId: Types.ObjectId, id: string) {
  const request = await CollectionRequest.findOne({ _id: id, ...assignedTo(operatorId) });
  if (!request) throw ApiError.notFound('Request not found');
  return request;
}

export const listAssignedRequests = (operatorId: Types.ObjectId, query: ListRequestsQuery) =>
  findRequests({ ...query, operator: undefined }, assignedTo(operatorId));

export const assignedStatusCounts = (operatorId: Types.ObjectId) =>
  countByStatus(assignedTo(operatorId));

/** An assigned request with the customer's contact details; admin notes stay hidden. */
export async function getAssignedRequest(operatorId: Types.ObjectId, id: string) {
  const request = await CollectionRequest.findOne({ _id: id, ...assignedTo(operatorId) })
    .select('-adminNotes')
    .populate('customer', 'name phone image')
    .populate('items.category', 'slug isActive')
    .populate('timeline.by', 'name role')
    .lean();
  if (!request) throw ApiError.notFound('Request not found');

  const payments = await Payment.find({ request: request._id })
    .select('amount currency method status transactionId paidAt createdAt')
    .sort({ createdAt: -1 })
    .lean();
  return { ...request, payments };
}

/** Numbers for the operator dashboard, over the requests assigned to them. */
export async function operatorSummary(operatorId: Types.ObjectId) {
  const months = lastMonthKeys(6);
  const [counts, weights, monthlyRows, upcoming, categories, recycling] = await Promise.all([
    countByStatus(assignedTo(operatorId)),
    CollectionRequest.aggregate<{ collectedKg: number; recycledKg: number; nonRecycledKg: number }>(
      [
        { $match: { ...assignedTo(operatorId), totalActualWeight: { $ne: null } } },
        {
          $group: {
            _id: null,
            collectedKg: { $sum: '$totalActualWeight' },
            recycledKg: { $sum: { $ifNull: ['$totalRecyclableWeight', 0] } },
            nonRecycledKg: { $sum: { $ifNull: ['$totalNonRecyclableWeight', 0] } },
          },
        },
      ],
    ),
    CollectionRequest.aggregate<{ _id: string; pickups: number; weightKg: number }>([
      {
        $match: {
          ...assignedTo(operatorId),
          'collectionDetails.collectedAt': { $gte: startOfDhakaDay(`${months[0]}-01`) },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m',
              date: '$collectionDetails.collectedAt',
              timezone: 'Asia/Dhaka',
            },
          },
          pickups: { $sum: 1 },
          weightKg: { $sum: '$totalActualWeight' },
        },
      },
    ]),
    findRequests(
      {
        page: 1,
        limit: 5,
        status: ['SCHEDULED'],
        sortBy: 'scheduledDate',
        sortOrder: 'asc',
      } as ListRequestsQuery,
      assignedTo(operatorId),
    ),
    categoryBreakdown(assignedTo(operatorId)),
    recyclingBreakdown(assignedTo(operatorId)),
  ]);

  const byMonth = new Map(monthlyRows.map((row) => [row._id, row]));
  return {
    totalAssigned: counts.ALL ?? 0,
    newAssigned: counts.APPROVED ?? 0,
    scheduled: counts.SCHEDULED ?? 0,
    // Collected but not completed yet: waiting for payment or for recycling.
    collected: (counts.COLLECTED ?? 0) + (counts.AWAITING_PAYMENT ?? 0) + (counts.PAID ?? 0),
    toProcess: counts.PAID ?? 0,
    completed: counts.COMPLETED ?? 0,
    collectedKg: round2(weights[0]?.collectedKg ?? 0),
    recycledKg: round2(weights[0]?.recycledKg ?? 0),
    nonRecycledKg: round2(weights[0]?.nonRecycledKg ?? 0),
    statusCounts: counts,
    monthly: months.map((month) => ({
      month,
      pickups: byMonth.get(month)?.pickups ?? 0,
      weightKg: round2(byMonth.get(month)?.weightKg ?? 0),
    })),
    upcoming: upcoming.requests,
    categories: categories.map((row) => ({
      category: row._id,
      name: row.name,
      collectedKg: round2(row.collectedKg),
      requests: row.requests,
    })),
    pendingKg: recycling.pendingKg,
  };
}

/**
 * APPROVED → SCHEDULED with a confirmed day and window. A scheduled pickup can
 * be moved again until it is collected.
 */
export async function scheduleRequest(user: AuthUser, id: string, input: ScheduleRequestInput) {
  const request = await findAssigned(user._id, id);

  const earliest = dhakaDateFromToday(0);
  const latest = dhakaDateFromToday(REQUEST_RULES.maxDaysAhead);
  if (input.date < earliest || input.date > latest) {
    throw fieldError(
      'date',
      `Choose a date from today up to ${REQUEST_RULES.maxDaysAhead} days ahead`,
    );
  }

  const date = startOfDhakaDay(input.date);
  const when = `${formatDhakaDate(date)}, ${input.timeSlot}`;
  const rescheduling = request.status === 'SCHEDULED';
  const now = new Date();

  if (rescheduling) {
    const unchanged =
      request.schedule?.date?.getTime() === date.getTime() &&
      request.schedule?.timeSlot === input.timeSlot;
    if (unchanged) throw ApiError.conflict(`This pickup is already scheduled for ${when}`);
    request.timeline.push({
      status: 'SCHEDULED',
      note: input.note ?? `Rescheduled to ${when}`,
      by: user._id,
      byRole: 'operator',
      at: now,
    });
  } else {
    moveTo(
      request,
      'SCHEDULED',
      { id: user._id, role: 'operator' },
      input.note ?? `Pickup on ${when}`,
    );
  }
  request.schedule = { date, timeSlot: input.timeSlot, confirmedAt: now };
  await request.save();

  await notify(request.customer, {
    type: 'REQUEST',
    title: rescheduling ? 'Pickup rescheduled' : 'Pickup scheduled',
    message: `${user.name} will collect ${request.requestNo} on ${when}.`,
    link: requestLink.customer(request._id),
  });

  return getAssignedRequest(user._id, id);
}

/**
 * SCHEDULED → COLLECTED → AWAITING_PAYMENT. The operator records the measured
 * weight of every category; the final fee is calculated here from those weights
 * and the prices saved on the request, never taken from the client.
 */
export async function collectRequest(user: AuthUser, id: string, input: CollectRequestInput) {
  const request = await findAssigned(user._id, id);
  assertTransition(request.status, 'COLLECTED');

  // The proof photo is optional; when given it must be one uploaded through EcoCollect.
  if (input.proofImage && !isOwnImageUrl(input.proofImage, 'collections')) {
    throw fieldError('proofImage', 'Upload the proof photo through EcoCollect');
  }

  const weights = new Map(input.items.map((item) => [item.itemId, item.actualWeight]));
  if (weights.size !== input.items.length) {
    throw fieldError('items', 'Each category can only be weighed once');
  }
  for (const itemId of weights.keys()) {
    if (!request.items.id(itemId))
      throw fieldError('items', 'One of the items is not part of this request');
  }

  const now = new Date();
  let collectedAt = input.collectedAt ? new Date(input.collectedAt) : now;
  if (collectedAt.getTime() > now.getTime() + 5 * 60_000) {
    throw fieldError('collectedAt', 'Collection time cannot be in the future');
  }
  // The form sends the time to the minute, so a collection recorded in the same minute
  // as the request can look a few seconds early. That counts as the request time.
  const requestMinute = Math.floor(request.createdAt.getTime() / 60_000) * 60_000;
  if (collectedAt.getTime() < requestMinute) {
    throw fieldError('collectedAt', 'Collection time cannot be before the request was made');
  }
  if (collectedAt < request.createdAt) collectedAt = request.createdAt;

  request.items.forEach((item, index) => {
    const weight = weights.get(String(item._id));
    if (weight === undefined) {
      throw fieldError(
        `items.${index}.actualWeight`,
        `Enter the actual weight for ${item.categoryName}`,
      );
    }
    item.actualWeight = weight;
    // Nothing to sort if the category turned out to be empty.
    if (weight === 0) {
      item.recyclableWeight = 0;
      item.nonRecyclableWeight = 0;
      item.processingStatus = 'PROCESSED';
      item.processingNotes = 'Nothing collected in this category';
      item.processedAt = now;
    }
  });

  const totalWeight = round2(
    request.items.reduce((sum, item) => sum + (item.actualWeight ?? 0), 0),
  );
  const finalFee = calculateFee(request.items, 'actualWeight');

  request.collectionDetails = { collectedAt, proofImage: input.proofImage, notes: input.notes };
  request.totalActualWeight = totalWeight;
  request.finalFee = finalFee;

  const operator = { id: user._id, role: 'operator' as const };
  moveTo(request, 'COLLECTED', operator, `Collected ${kg(totalWeight)}`);
  moveTo(
    request,
    'AWAITING_PAYMENT',
    { role: 'system' },
    `Final fee ${taka(finalFee)} calculated from the measured weight`,
  );
  await request.save();

  await Promise.all([
    notify(request.customer, {
      type: 'PAYMENT',
      title: 'Waste collected: payment due',
      message: `We collected ${kg(totalWeight)} for ${request.requestNo}. Your final fee is ${taka(finalFee)}. Pay online to finish the pickup.`,
      link: requestLink.customer(request._id),
    }),
    notifyAdmins({
      type: 'REQUEST',
      title: 'Pickup collected',
      message: `${user.name} collected ${request.requestNo}: ${kg(totalWeight)}, ${taka(finalFee)}.`,
      link: requestLink.admin(request._id),
    }),
  ]);

  return getAssignedRequest(user._id, id);
}

/**
 * Record how one category was sorted after payment. Recyclable and
 * non-recyclable weights must add up to the collected weight. Once every
 * category is processed the operator can complete the request (completeRequest).
 */
export async function processItem(
  user: AuthUser,
  id: string,
  itemId: string,
  input: ProcessItemInput,
) {
  const request = await findAssigned(user._id, id);
  if (request.status === 'COMPLETED') throw ApiError.conflict('This request is already completed');
  if (request.status !== 'PAID') {
    throw ApiError.conflict('Recycling can be recorded only after the customer has paid');
  }

  const item = request.items.id(itemId);
  if (!item) throw ApiError.notFound('Item not found in this request');
  if (item.processingStatus === 'PROCESSED') {
    throw ApiError.conflict(`${item.categoryName} is already processed`);
  }

  const actual = item.actualWeight ?? 0;
  if (Math.abs(input.recyclableWeight + input.nonRecyclableWeight - actual) > 0.01) {
    throw fieldError(
      'recyclableWeight',
      `Recyclable and non-recyclable weights must add up to ${kg(actual)}`,
    );
  }

  let center: { _id: Types.ObjectId; name: string } | null = null;
  if (input.recyclingCenter) {
    const found = await RecyclingCenter.findOne({ _id: input.recyclingCenter, isActive: true })
      .select('name acceptedCategories')
      .lean();
    if (!found) throw fieldError('recyclingCenter', 'Choose an active recycling center');
    const accepts =
      found.acceptedCategories.length === 0 ||
      found.acceptedCategories.some((category) => category.equals(item.category));
    if (!accepts) {
      throw fieldError('recyclingCenter', `${found.name} does not accept ${item.categoryName}`);
    }
    center = found;
  }

  const now = new Date();
  item.recyclableWeight = input.recyclableWeight;
  item.nonRecyclableWeight = input.nonRecyclableWeight;
  item.recyclingCenter = center?._id ?? null;
  item.recyclingCenterName = center?.name;
  item.processingNotes = input.notes;
  item.processingStatus = 'PROCESSED';
  item.processedAt = now;
  await request.save();

  return getAssignedRequest(user._id, id);
}

/**
 * PAID → COMPLETED. The operator marks the request as completed once every
 * category has been processed; the recycling totals are saved and the customer
 * is notified.
 */
export async function completeRequest(user: AuthUser, id: string) {
  const request = await findAssigned(user._id, id);
  if (request.status === 'COMPLETED') throw ApiError.conflict('This request is already completed');
  if (request.status !== 'PAID') {
    throw ApiError.conflict('Only a paid request can be completed');
  }

  const pending = request.items.filter((entry) => entry.processingStatus !== 'PROCESSED');
  if (pending.length > 0) {
    throw ApiError.conflict(
      `Record the recycling for ${pending.map((entry) => entry.categoryName).join(', ')} first`,
    );
  }

  request.totalRecyclableWeight = round2(
    request.items.reduce((sum, entry) => sum + (entry.recyclableWeight ?? 0), 0),
  );
  request.totalNonRecyclableWeight = round2(
    request.items.reduce((sum, entry) => sum + (entry.nonRecyclableWeight ?? 0), 0),
  );
  moveTo(
    request,
    'COMPLETED',
    { id: user._id, role: 'operator' },
    `Recycling recorded: ${kg(request.totalRecyclableWeight)} recycled`,
  );
  await request.save();

  await Promise.all([
    notify(request.customer, {
      type: 'RECYCLING',
      title: 'Pickup completed',
      message: `${request.requestNo} is complete: ${kg(request.totalRecyclableWeight)} of your waste was recycled. Thank you!`,
      link: requestLink.customer(request._id),
    }),
    notifyAdmins({
      type: 'RECYCLING',
      title: 'Request completed',
      message: `${user.name} finished recycling ${request.requestNo}.`,
      link: requestLink.admin(request._id),
    }),
  ]);

  return getAssignedRequest(user._id, id);
}
