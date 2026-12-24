import { Types } from 'mongoose';
import { isOwnImageUrl } from '../../config/cloudinary.js';
import { ApiError } from '../../utils/ApiError.js';
import { dhakaDateFromToday, startOfDhakaDay } from '../../utils/date.js';
import type { AuthUser } from '../../middlewares/auth.js';
import { Area } from '../area/area.model.js';
import { Category } from '../category/category.model.js';
import { notify, notifyAdmins } from '../notification/notification.service.js';
import { Payment } from '../payment/payment.model.js';
import { recyclingBreakdown } from '../stats/stats.admin.service.js';
import { User } from '../user/user.model.js';
import { CollectionRequest } from './request.model.js';
import { countByStatus, findRequests, requestLink } from './request.query.js';
import {
  REQUEST_RULES,
  type CreateRequestInput,
  type ListRequestsQuery,
} from './request.validation.js';
import {
  PRE_COLLECTION_STATUSES,
  STATUS_LABELS,
  calculateFee,
  generateRequestNo,
  moveTo,
  round2,
} from './request.workflow.js';

const fieldError = (field: string, message: string) =>
  ApiError.badRequest('Validation failed', [{ field, message }]);

const isDuplicateRequestNo = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 11000 &&
  'keyPattern' in error &&
  typeof error.keyPattern === 'object' &&
  error.keyPattern !== null &&
  'requestNo' in error.keyPattern;

/**
 * Submit a pickup request. Category names and prices are copied from the
 * database (never trusted from the client), so later price changes don't
 * affect it. It starts as REQUESTED and UNPAID.
 */
export async function createRequest(user: AuthUser, input: CreateRequestInput) {
  const { items, pickup, contactPhone } = input;

  // Pickup day: from tomorrow up to 30 days ahead (Bangladesh time).
  const earliest = dhakaDateFromToday(REQUEST_RULES.minDaysAhead);
  const latest = dhakaDateFromToday(REQUEST_RULES.maxDaysAhead);
  if (pickup.preferredDate < earliest || pickup.preferredDate > latest) {
    throw fieldError(
      'pickup.preferredDate',
      `Choose a pickup date between ${earliest} and ${latest}`,
    );
  }

  const area = await Area.findOne({ _id: pickup.area, isActive: true }).lean();
  if (!area) throw fieldError('pickup.area', 'Choose an active service area from the list');

  const categoryIds = items.map((item) => new Types.ObjectId(item.category));
  const categories = await Category.find({ _id: { $in: categoryIds }, isActive: true }).lean();
  const byId = new Map(categories.map((category) => [String(category._id), category]));

  const requestItems = items.map((item, index) => {
    const category = byId.get(item.category);
    if (!category) {
      throw fieldError(`items.${index}.category`, 'This category is not available any more');
    }
    if (item.image && !isOwnImageUrl(item.image, 'requests')) {
      throw fieldError(`items.${index}.image`, 'Upload the photo through EcoCollect');
    }
    return {
      category: category._id,
      categoryName: category.name,
      categoryImage: category.image,
      unitPrice: category.pricePerKg,
      estimatedWeight: item.estimatedWeight,
      description: item.description,
      image: item.image,
    };
  });

  const now = new Date();
  const base = {
    customer: user._id,
    customerSnapshot: { name: user.name, email: user.email, phone: contactPhone },
    items: requestItems,
    pickup: {
      address: pickup.address,
      area: area._id,
      areaName: area.name,
      city: area.city,
      preferredDate: startOfDhakaDay(pickup.preferredDate),
      timeSlot: pickup.timeSlot,
      instructions: pickup.instructions,
    },
    totalEstimatedWeight: round2(requestItems.reduce((sum, item) => sum + item.estimatedWeight, 0)),
    estimatedFee: calculateFee(requestItems, 'estimatedWeight'),
    status: 'REQUESTED' as const,
    paymentStatus: 'UNPAID' as const,
    timeline: [
      {
        status: 'REQUESTED' as const,
        note: 'Request submitted',
        by: user._id,
        byRole: 'customer' as const,
        at: now,
      },
    ],
  };

  // The request number is random; retry in the rare case it already exists.
  let request;
  for (let attempt = 0; !request; attempt++) {
    try {
      request = await CollectionRequest.create({ ...base, requestNo: generateRequestNo(now) });
    } catch (error) {
      if (!isDuplicateRequestNo(error) || attempt >= 4) throw error;
    }
  }

  // Remember the phone number for next time if the profile has none (e.g. Google sign-up).
  if (!user.phone) await User.updateOne({ _id: user._id }, { phone: contactPhone });

  await Promise.all([
    notify(user._id, {
      type: 'REQUEST',
      title: 'Pickup request submitted',
      message: `We received request ${request.requestNo}. We'll let you know once it is approved.`,
      link: requestLink.customer(request._id),
    }),
    notifyAdmins({
      type: 'REQUEST',
      title: 'New pickup request',
      message: `${user.name} requested a pickup in ${area.name} (${request.requestNo}).`,
      link: requestLink.admin(request._id),
    }),
  ]);

  return request.toObject();
}

export const listMyRequests = (customerId: Types.ObjectId, query: ListRequestsQuery) =>
  findRequests({ ...query, operator: undefined }, { customer: customerId });

export const myStatusCounts = (customerId: Types.ObjectId) =>
  countByStatus({ customer: customerId });

/** Numbers for the customer dashboard, from real aggregations over their own data. */
export async function customerSummary(customerId: Types.ObjectId) {
  const [counts, waste, paid, recent, recycling] = await Promise.all([
    countByStatus({ customer: customerId }),
    CollectionRequest.aggregate<{ collectedKg: number; recycledKg: number; pickups: number }>([
      { $match: { customer: customerId, totalActualWeight: { $ne: null } } },
      {
        $group: {
          _id: null,
          collectedKg: { $sum: '$totalActualWeight' },
          recycledKg: { $sum: { $ifNull: ['$totalRecyclableWeight', 0] } },
          pickups: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate<{ totalPaid: number; payments: number }>([
      { $match: { customer: customerId, status: 'PAID' } },
      { $group: { _id: null, totalPaid: { $sum: '$amount' }, payments: { $sum: 1 } } },
    ]),
    findRequests(
      { page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' } as ListRequestsQuery,
      { customer: customerId },
    ),
    recyclingBreakdown({ customer: customerId }),
  ]);

  return {
    totalRequests: counts.ALL ?? 0,
    // Waiting on us: not yet approved, or approved but not yet scheduled.
    pending: (counts.REQUESTED ?? 0) + (counts.APPROVED ?? 0),
    scheduled: counts.SCHEDULED ?? 0,
    completed: counts.COMPLETED ?? 0,
    awaitingPayment: counts.AWAITING_PAYMENT ?? 0,
    collectedKg: round2(waste[0]?.collectedKg ?? 0),
    recycledKg: round2(waste[0]?.recycledKg ?? 0),
    nonRecycledKg: recycling.nonRecycledKg,
    pendingKg: recycling.pendingKg,
    collectedPickups: waste[0]?.pickups ?? 0,
    totalPaid: round2(paid[0]?.totalPaid ?? 0),
    payments: paid[0]?.payments ?? 0,
    statusCounts: counts,
    recent: recent.requests,
  };
}

/** A customer's own request. Anyone else's looks like it doesn't exist. */
export async function getMyRequest(customerId: Types.ObjectId, id: string) {
  const request = await CollectionRequest.findOne({ _id: id, customer: customerId })
    .select('-adminNotes -timeline.by')
    .populate('operator', 'name phone image')
    .populate('items.category', 'slug isActive')
    .lean();
  if (!request) throw ApiError.notFound('Request not found');

  const payments = await Payment.find({ request: request._id })
    .select(
      'amount currency method cardBrand cardLast4 status transactionId paidAt receiptUrl failureReason refundedAt createdAt',
    )
    .sort({ createdAt: -1 })
    .lean();

  return { ...request, payments };
}

/** Customers may cancel only before collection. */
export async function cancelMyRequest(user: AuthUser, id: string, reason?: string) {
  const request = await CollectionRequest.findOne({ _id: id, customer: user._id });
  if (!request) throw ApiError.notFound('Request not found');

  if (request.status === 'CANCELLED') throw ApiError.conflict('This request is already cancelled');
  if (!PRE_COLLECTION_STATUSES.includes(request.status)) {
    throw ApiError.conflict(
      `This request is ${STATUS_LABELS[request.status].toLowerCase()} and can no longer be cancelled`,
    );
  }

  request.cancellationReason = reason;
  moveTo(
    request,
    'CANCELLED',
    { id: user._id, role: 'customer' },
    reason ?? 'Cancelled by customer',
  );
  await request.save();

  const message = `${user.name} cancelled request ${request.requestNo}.`;
  await Promise.all([
    notifyAdmins({
      type: 'REQUEST',
      title: 'Request cancelled',
      message,
      link: requestLink.admin(request._id),
    }),
    notify(request.operator, {
      type: 'REQUEST',
      title: 'Assigned request cancelled',
      message,
      link: requestLink.operator(request._id),
    }),
  ]);

  return getMyRequest(user._id, id);
}
