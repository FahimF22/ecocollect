import { Types, type QueryFilter } from 'mongoose';
import {
  deleteAuthRecords,
  revokeSessions,
  setCredentialPassword,
} from '../../config/authStore.js';
import type { RequestStatus } from '../../constants/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { activeFilter } from '../../utils/validation.js';
import { Area } from '../area/area.model.js';
import { Notification } from '../notification/notification.model.js';
import { notify } from '../notification/notification.service.js';
import { CollectionRequest } from '../request/request.model.js';
import { REASSIGNABLE_STATUSES } from '../request/request.workflow.js';
import { User, type UserDoc } from '../user/user.model.js';
import type {
  CreateOperatorInput,
  ListOperatorsQuery,
  UpdateOperatorInput,
} from './operator.validation.js';

const OPERATOR_FIELDS = 'name email phone image area isActive createdAt updatedAt';

/** Requests the operator still has to act on (not finished, rejected or cancelled). */
const IN_PROGRESS: RequestStatus[] = [
  'APPROVED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
];
const COLLECTED_OR_LATER: RequestStatus[] = ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'];

export interface OperatorStats {
  totalAssigned: number;
  inProgress: number;
  completed: number;
  collectedKg: number;
}

const EMPTY_STATS: OperatorStats = {
  totalAssigned: 0,
  inProgress: 0,
  completed: 0,
  collectedKg: 0,
};

/** Workload numbers for each operator, from one aggregation over their requests. */
async function statsFor(ids: Types.ObjectId[]) {
  if (ids.length === 0) return new Map<string, OperatorStats>();
  const rows = await CollectionRequest.aggregate<{ _id: Types.ObjectId } & OperatorStats>([
    { $match: { operator: { $in: ids } } },
    {
      $group: {
        _id: '$operator',
        totalAssigned: { $sum: 1 },
        inProgress: { $sum: { $cond: [{ $in: ['$status', IN_PROGRESS] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
        collectedKg: {
          $sum: {
            $cond: [
              { $in: ['$status', COLLECTED_OR_LATER] },
              { $ifNull: ['$totalActualWeight', 0] },
              0,
            ],
          },
        },
      },
    },
  ]);
  return new Map(
    rows.map(({ _id, ...stats }) => [
      String(_id),
      { ...stats, collectedKg: Math.round(stats.collectedKg * 100) / 100 },
    ]),
  );
}

async function findOperator(id: string) {
  const operator = await User.findOne({ _id: id, role: 'operator' });
  if (!operator) throw ApiError.notFound('Operator not found');
  return operator;
}

async function assertEmailAvailable(email: string, exceptId?: Types.ObjectId) {
  const taken = await User.exists({ email, ...(exceptId && { _id: { $ne: exceptId } }) });
  if (taken) throw ApiError.conflict('An account with this email already exists');
}

async function assertActiveArea(area: string | null | undefined) {
  if (!area) return;
  if (!(await Area.exists({ _id: area, isActive: true }))) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'area', message: 'Choose an active service area' },
    ]);
  }
}

export async function listOperators(query: ListOperatorsQuery) {
  const { page, limit, search, status, area, sortBy, sortOrder } = query;

  const filter: QueryFilter<UserDoc> = { role: 'operator', ...activeFilter(status) };
  if (area) filter.area = new Types.ObjectId(area);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }

  const [operators, total] = await Promise.all([
    User.find(filter)
      .select(OPERATOR_FIELDS)
      .populate('area', 'name city')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1, _id: 1 })
      .collation({ locale: 'en' })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const stats = await statsFor(operators.map((operator) => operator._id));

  return {
    operators: operators.map((operator) => ({
      ...operator,
      stats: stats.get(String(operator._id)) ?? EMPTY_STATS,
    })),
    meta: paginationMeta(total, page, limit),
  };
}

/** Active operators for the "assign operator" dropdown, busiest last. */
export async function listAssignableOperators() {
  const operators = await User.find({ role: 'operator', isActive: true })
    .select('name email phone area')
    .populate('area', 'name city')
    .sort({ name: 1 })
    .lean();
  const stats = await statsFor(operators.map((operator) => operator._id));
  return operators.map((operator) => ({
    ...operator,
    inProgress: stats.get(String(operator._id))?.inProgress ?? 0,
  }));
}

export async function getOperator(id: string) {
  const operator = await User.findOne({ _id: id, role: 'operator' })
    .select(OPERATOR_FIELDS)
    .populate('area', 'name city isActive')
    .lean();
  if (!operator) throw ApiError.notFound('Operator not found');

  const [stats, byStatus] = await Promise.all([
    statsFor([operator._id]),
    CollectionRequest.aggregate<{ _id: RequestStatus; count: number }>([
      { $match: { operator: operator._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  return {
    ...operator,
    stats: stats.get(String(operator._id)) ?? EMPTY_STATS,
    statusBreakdown: Object.fromEntries(byStatus.map((row) => [row._id, row.count])),
  };
}

/**
 * Create an operator login: a `user` document (role operator) plus a Better Auth
 * credential account holding the bcrypt hash of the temporary password.
 */
export async function createOperator(input: CreateOperatorInput, adminName: string) {
  await assertEmailAvailable(input.email);
  await assertActiveArea(input.area);

  const operator = await User.create({
    name: input.name,
    email: input.email,
    emailVerified: false,
    image: null,
    role: 'operator',
    phone: input.phone,
    isActive: true,
    area: input.area,
  });

  try {
    await setCredentialPassword(operator._id, input.password);
  } catch (error) {
    await operator.deleteOne();
    throw error;
  }

  await notify(operator._id, {
    type: 'ACCOUNT',
    title: 'Welcome to EcoCollect',
    message: `${adminName} created your operator account. Please change your temporary password from your profile.`,
    link: '/operator/profile',
  });

  return getOperator(String(operator._id));
}

export async function updateOperator(id: string, input: UpdateOperatorInput) {
  const operator = await findOperator(id);

  if (input.email && input.email !== operator.email) {
    await assertEmailAvailable(input.email, operator._id);
  }
  if (input.area !== undefined && String(input.area) !== String(operator.area)) {
    await assertActiveArea(input.area);
  }

  operator.set(input);
  await operator.save();
  return getOperator(id);
}

/** Deactivating signs the operator out; their open pickups must be reassigned first. */
export async function setOperatorStatus(id: string, isActive: boolean) {
  const operator = await findOperator(id);

  if (!isActive) {
    const open = await CollectionRequest.countDocuments({
      operator: operator._id,
      status: { $in: REASSIGNABLE_STATUSES },
    });
    if (open > 0) {
      throw ApiError.conflict(
        `This operator has ${open} approved or scheduled request${open === 1 ? '' : 's'}. Reassign ${open === 1 ? 'it' : 'them'} before deactivating the account.`,
      );
    }
  }

  operator.isActive = isActive;
  await operator.save();
  if (!isActive) await revokeSessions(operator._id);

  return getOperator(id);
}

export async function resetOperatorPassword(id: string, password: string) {
  const operator = await findOperator(id);
  await setCredentialPassword(operator._id, password);
  await revokeSessions(operator._id);
  await notify(operator._id, {
    type: 'ACCOUNT',
    title: 'Your password was reset',
    message:
      'An admin set a new temporary password for your account. Please change it after signing in.',
    link: '/operator/profile',
  });
}

/** Operators who ever had a request keep their record; deactivate them instead. */
export async function deleteOperator(id: string) {
  const operator = await findOperator(id);

  const assigned = await CollectionRequest.countDocuments({ operator: operator._id });
  if (assigned > 0) {
    throw ApiError.conflict(
      `This operator has handled ${assigned} request${assigned === 1 ? '' : 's'}. Deactivate the account instead so the history stays intact.`,
    );
  }

  await operator.deleteOne();
  await Promise.all([
    deleteAuthRecords(operator._id),
    Notification.deleteMany({ user: operator._id }),
  ]);
}
