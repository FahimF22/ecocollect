import type { Types } from 'mongoose';
import type { AuthUser } from '../../middlewares/auth.js';
import { ApiError } from '../../utils/ApiError.js';
import { notify } from '../notification/notification.service.js';
import { Payment } from '../payment/payment.model.js';
import { User } from '../user/user.model.js';
import { CollectionRequest } from './request.model.js';
import { countByStatus, findRequests, requestLink } from './request.query.js';
import type { ListRequestsQuery } from './request.validation.js';
import { REASSIGNABLE_STATUSES, STATUS_LABELS, moveTo } from './request.workflow.js';

export const listAllRequests = (query: ListRequestsQuery) => findRequests(query, {});

export const allStatusCounts = () => countByStatus({});

async function findRequest(id: string) {
  const request = await CollectionRequest.findById(id);
  if (!request) throw ApiError.notFound('Request not found');
  return request;
}

/** Only active operators can be given work. */
async function findActiveOperator(id: string) {
  const operator = await User.findOne({ _id: id, role: 'operator' }).select('name isActive').lean();
  if (!operator) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'operatorId', message: 'Operator not found' },
    ]);
  }
  if (!operator.isActive) {
    throw ApiError.badRequest('Validation failed', [
      {
        field: 'operatorId',
        message: `${operator.name} is deactivated. Choose an active operator.`,
      },
    ]);
  }
  return operator;
}

/** Everything about a request, including payment attempts and who did what. */
export async function getRequestForAdmin(id: string) {
  const request = await CollectionRequest.findById(id)
    .populate('customer', 'name email phone image isActive')
    .populate({
      path: 'operator',
      select: 'name email phone image isActive area',
      populate: { path: 'area', select: 'name city' },
    })
    .populate('items.category', 'slug isActive')
    .populate('timeline.by', 'name role')
    .lean();
  if (!request) throw ApiError.notFound('Request not found');

  const payments = await Payment.find({ request: request._id }).sort({ createdAt: -1 }).lean();
  return { ...request, payments };
}

/** REQUESTED → APPROVED, with an active operator assigned. */
export async function approveRequest(
  id: string,
  operatorId: string,
  admin: AuthUser,
  note?: string,
) {
  const request = await findRequest(id);
  const operator = await findActiveOperator(operatorId);

  request.operator = operator._id;
  moveTo(
    request,
    'APPROVED',
    { id: admin._id, role: 'admin' },
    note ?? `Approved and assigned to ${operator.name}`,
  );
  await request.save();

  await Promise.all([
    notify(request.customer, {
      type: 'REQUEST',
      title: 'Pickup request approved',
      message: `Request ${request.requestNo} was approved. ${operator.name} will confirm the pickup schedule.`,
      link: requestLink.customer(request._id),
    }),
    notify(operator._id, {
      type: 'REQUEST',
      title: 'New pickup assigned',
      message: `You have been assigned request ${request.requestNo} in ${request.pickup?.areaName}. Please confirm the schedule.`,
      link: requestLink.operator(request._id),
    }),
  ]);

  return getRequestForAdmin(id);
}

/** Reject before collection, always with a reason the customer can read. */
export async function rejectRequest(id: string, reason: string, admin: AuthUser) {
  const request = await findRequest(id);

  moveTo(request, 'REJECTED', { id: admin._id, role: 'admin' }, reason);
  request.rejectionReason = reason;
  await request.save();

  await Promise.all([
    notify(request.customer, {
      type: 'REQUEST',
      title: 'Pickup request rejected',
      message: `Request ${request.requestNo} was rejected: ${reason}`,
      link: requestLink.customer(request._id),
    }),
    notify(request.operator, {
      type: 'REQUEST',
      title: 'Assigned request rejected',
      message: `Request ${request.requestNo} was rejected by an admin and removed from your list of tasks.`,
      link: requestLink.operator(request._id),
    }),
  ]);

  return getRequestForAdmin(id);
}

/**
 * Give an approved or scheduled request to another operator. The status and
 * any confirmed schedule stay as they are; the change is recorded in the timeline.
 */
export async function reassignRequest(
  id: string,
  operatorId: string,
  admin: AuthUser,
  note?: string,
) {
  const request = await findRequest(id);

  if (!REASSIGNABLE_STATUSES.includes(request.status)) {
    throw ApiError.conflict(
      `Only approved or scheduled requests can be reassigned. This one is ${STATUS_LABELS[request.status].toLowerCase()}.`,
    );
  }
  if (String(request.operator) === operatorId) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'operatorId', message: 'This operator is already assigned' },
    ]);
  }

  const operator = await findActiveOperator(operatorId);
  const previous = request.operator
    ? await User.findById(request.operator).select('name').lean()
    : null;

  request.operator = operator._id;
  request.timeline.push({
    status: request.status,
    note: note ?? `Reassigned from ${previous?.name ?? 'no one'} to ${operator.name}`,
    by: admin._id,
    byRole: 'admin',
    at: new Date(),
  });
  await request.save();

  await Promise.all([
    notify(operator._id, {
      type: 'REQUEST',
      title: 'Pickup reassigned to you',
      message: `Request ${request.requestNo} in ${request.pickup?.areaName} is now yours.${request.status === 'SCHEDULED' ? ' The confirmed schedule stays the same.' : ' Please confirm the schedule.'}`,
      link: requestLink.operator(request._id),
    }),
    notify(previous?._id as Types.ObjectId | undefined, {
      type: 'REQUEST',
      title: 'Pickup reassigned',
      message: `Request ${request.requestNo} was reassigned to another operator.`,
    }),
    notify(request.customer, {
      type: 'REQUEST',
      title: 'Collection operator changed',
      message: `${operator.name} will now handle request ${request.requestNo}.`,
      link: requestLink.customer(request._id),
    }),
  ]);

  return getRequestForAdmin(id);
}

/** Private notes only admins can see. */
export async function updateAdminNotes(id: string, adminNotes: string) {
  const request = await findRequest(id);
  request.adminNotes = adminNotes;
  await request.save();
  return getRequestForAdmin(id);
}

/**
 * Only rejected or cancelled requests can be deleted, and never one with a
 * collection or payment record.
 */
export async function deleteRequest(id: string) {
  const request = await findRequest(id);

  if (request.status !== 'REJECTED' && request.status !== 'CANCELLED') {
    throw ApiError.conflict('Only rejected or cancelled requests can be deleted');
  }
  const hasPayment = await Payment.exists({ request: request._id });
  if (request.collectionDetails?.collectedAt || hasPayment) {
    throw ApiError.conflict('Requests with collection or payment records can never be deleted');
  }

  await request.deleteOne();
}
