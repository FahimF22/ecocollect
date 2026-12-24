import { Types, type QueryFilter } from 'mongoose';
import type { RequestStatus } from '../../constants/index.js';
import { addDays, startOfDhakaDay } from '../../utils/date.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { CollectionRequest, type CollectionRequestDoc } from './request.model.js';
import type { ListRequestsQuery } from './request.validation.js';

/** What a request list row needs; details pages load the full document. */
const LIST_FIELDS = [
  'requestNo',
  'customer',
  'customerSnapshot',
  'items._id',
  'items.category',
  'items.categoryName',
  'items.categoryImage',
  'items.unitPrice',
  'items.estimatedWeight',
  'items.actualWeight',
  'items.processingStatus',
  'items.recyclableWeight',
  'items.nonRecyclableWeight',
  'items.recyclingCenterName',
  'pickup',
  'operator',
  'schedule',
  'status',
  'paymentStatus',
  'totalEstimatedWeight',
  'totalActualWeight',
  'totalRecyclableWeight',
  'totalNonRecyclableWeight',
  'collectionDetails.collectedAt',
  'paidAt',
  'completedAt',
  'estimatedFee',
  'finalFee',
  'createdAt',
  'updatedAt',
].join(' ');

const SORT_FIELDS: Record<ListRequestsQuery['sortBy'], string> = {
  createdAt: 'createdAt',
  preferredDate: 'pickup.preferredDate',
  scheduledDate: 'schedule.date',
  estimatedFee: 'estimatedFee',
  finalFee: 'finalFee',
  requestNo: 'requestNo',
};

/**
 * Turn list filters into a MongoDB query. `scope` always wins, so a customer's
 * or operator's list can never reach beyond their own requests.
 */
export function buildRequestFilter(
  query: ListRequestsQuery,
  scope: QueryFilter<CollectionRequestDoc>,
) {
  const { search, status, paymentStatus, area, operator, category, from, to } = query;
  const filter: QueryFilter<CollectionRequestDoc> = {};

  if (status?.length) filter.status = { $in: status };
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (area) filter['pickup.area'] = new Types.ObjectId(area);
  if (operator) filter.operator = new Types.ObjectId(operator);
  if (category) filter['items.category'] = new Types.ObjectId(category);
  if (from || to) {
    filter.createdAt = {
      ...(from && { $gte: startOfDhakaDay(from) }),
      ...(to && { $lt: addDays(startOfDhakaDay(to), 1) }),
    };
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { requestNo: pattern },
      { 'customerSnapshot.name': pattern },
      { 'customerSnapshot.email': pattern },
      { 'customerSnapshot.phone': pattern },
      { 'pickup.address': pattern },
      { 'pickup.areaName': pattern },
    ];
  }

  return { ...filter, ...scope };
}

/** Paginated, sorted request list for any role. */
export async function findRequests(
  query: ListRequestsQuery,
  scope: QueryFilter<CollectionRequestDoc>,
) {
  const filter = buildRequestFilter(query, scope);
  const { page, limit, sortBy, sortOrder } = query;

  const [requests, total] = await Promise.all([
    CollectionRequest.find(filter)
      .select(LIST_FIELDS)
      .populate('operator', 'name phone')
      .sort({ [SORT_FIELDS[sortBy]]: sortOrder === 'asc' ? 1 : -1, _id: -1 })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    CollectionRequest.countDocuments(filter),
  ]);

  return { requests, meta: paginationMeta(total, page, limit) };
}

/** Number of requests in each status (for filter tabs), within a scope. */
export async function countByStatus(scope: QueryFilter<CollectionRequestDoc>) {
  const rows = await CollectionRequest.aggregate<{ _id: RequestStatus; count: number }>([
    { $match: scope },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const counts: Partial<Record<RequestStatus | 'ALL', number>> = { ALL: 0 };
  for (const row of rows) {
    counts[row._id] = row.count;
    counts.ALL! += row.count;
  }
  return counts;
}

/** In-app links to a request, per role. */
export const requestLink = {
  customer: (id: Types.ObjectId | string) => `/dashboard/requests/${id}`,
  operator: (id: Types.ObjectId | string) => `/operator/requests/${id}`,
  admin: (id: Types.ObjectId | string) => `/admin/requests/${id}`,
};
