import type { PipelineStage, Types } from 'mongoose';
import { startOfDhakaDay, lastMonthKeys } from '../../utils/date.js';
import { Area } from '../area/area.model.js';
import { Payment } from '../payment/payment.model.js';
import { RecyclingCenter } from '../recyclingCenter/recyclingCenter.model.js';
import { CollectionRequest } from '../request/request.model.js';
import { countByStatus } from '../request/request.query.js';
import { round2 } from '../request/request.workflow.js';
import { User } from '../user/user.model.js';
import { COLLECTED_STATUSES } from './stats.service.js';

const MONTHS = 12;

const monthKey = (field: string) => ({
  $dateToString: { format: '%Y-%m', date: field, timezone: 'Asia/Dhaka' },
});

/** Waste per category over collected requests (the actual, weighed amounts). */
export function categoryBreakdown(match: PipelineStage.Match['$match'] = {}) {
  return CollectionRequest.aggregate<{
    _id: Types.ObjectId;
    name: string;
    collectedKg: number;
    requests: number;
    fees: number;
  }>([
    { $match: { ...match, status: { $in: COLLECTED_STATUSES } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.category',
        name: { $last: '$items.categoryName' },
        collectedKg: { $sum: { $ifNull: ['$items.actualWeight', 0] } },
        requests: { $sum: 1 },
        fees: {
          $sum: { $multiply: [{ $ifNull: ['$items.actualWeight', 0] }, '$items.unitPrice'] },
        },
      },
    },
    { $sort: { collectedKg: -1, name: 1 } },
  ]);
}

/** Recycled, not recyclable, and still waiting to be sorted, from item records. */
export async function recyclingBreakdown(match: PipelineStage.Match['$match'] = {}) {
  const [row] = await CollectionRequest.aggregate<{
    recycledKg: number;
    nonRecycledKg: number;
    pendingKg: number;
  }>([
    { $match: { ...match, status: { $in: COLLECTED_STATUSES } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: null,
        recycledKg: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
        nonRecycledKg: { $sum: { $ifNull: ['$items.nonRecyclableWeight', 0] } },
        pendingKg: {
          $sum: {
            $cond: [
              { $eq: ['$items.processingStatus', 'PROCESSED'] },
              0,
              { $ifNull: ['$items.actualWeight', 0] },
            ],
          },
        },
      },
    },
  ]);
  return {
    recycledKg: round2(row?.recycledKg ?? 0),
    nonRecycledKg: round2(row?.nonRecycledKg ?? 0),
    pendingKg: round2(row?.pendingKg ?? 0),
  };
}

/**
 * Everything on the admin dashboard, computed from live records with MongoDB
 * aggregation pipelines (no stored counters).
 */
export async function adminDashboard() {
  const months = lastMonthKeys(MONTHS);
  const since = startOfDhakaDay(`${months[0]}-01`);

  const [
    customers,
    operators,
    activeOperators,
    counts,
    collected,
    revenue,
    monthlyRequests,
    monthlyRevenue,
    categories,
    recycling,
    areaRows,
    areaRevenueRows,
    areas,
    centerRows,
    centers,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'operator' }),
    User.countDocuments({ role: 'operator', isActive: true }),
    countByStatus({}),
    CollectionRequest.aggregate<{ collectedKg: number }>([
      { $match: { status: { $in: COLLECTED_STATUSES } } },
      { $group: { _id: null, collectedKg: { $sum: { $ifNull: ['$totalActualWeight', 0] } } } },
    ]),
    Payment.aggregate<{ total: number; payments: number }>([
      { $match: { status: 'PAID' } },
      { $group: { _id: null, total: { $sum: '$amount' }, payments: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate<{ _id: string; requests: number; completed: number }>([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: monthKey('$createdAt'),
          requests: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
        },
      },
    ]),
    Payment.aggregate<{ _id: string; revenue: number; payments: number }>([
      { $match: { status: 'PAID', paidAt: { $gte: since } } },
      {
        $group: {
          _id: monthKey('$paidAt'),
          revenue: { $sum: '$amount' },
          payments: { $sum: 1 },
        },
      },
    ]),
    categoryBreakdown(),
    recyclingBreakdown(),
    CollectionRequest.aggregate<{
      _id: Types.ObjectId;
      name: string;
      requests: number;
      completed: number;
      collectedKg: number;
    }>([
      {
        $group: {
          _id: '$pickup.area',
          name: { $last: '$pickup.areaName' },
          requests: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
          collectedKg: { $sum: { $ifNull: ['$totalActualWeight', 0] } },
        },
      },
    ]),
    // Revenue per area comes from verified payments, like the revenue total.
    Payment.aggregate<{ _id: Types.ObjectId; revenue: number }>([
      { $match: { status: 'PAID' } },
      {
        $lookup: {
          from: CollectionRequest.collection.name,
          localField: 'request',
          foreignField: '_id',
          as: 'request',
          pipeline: [{ $project: { 'pickup.area': 1 } }],
        },
      },
      { $unwind: '$request' },
      { $group: { _id: '$request.pickup.area', revenue: { $sum: '$amount' } } },
    ]),
    Area.find().select('name city isActive').lean(),
    CollectionRequest.aggregate<{
      _id: Types.ObjectId;
      items: number;
      recyclableKg: number;
      nonRecyclableKg: number;
      requests: number;
    }>([
      { $unwind: '$items' },
      {
        $match: { 'items.processingStatus': 'PROCESSED', 'items.recyclingCenter': { $ne: null } },
      },
      {
        $group: {
          _id: '$items.recyclingCenter',
          items: { $sum: 1 },
          recyclableKg: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
          nonRecyclableKg: { $sum: { $ifNull: ['$items.nonRecyclableWeight', 0] } },
          requestIds: { $addToSet: '$_id' },
        },
      },
      {
        $project: {
          items: 1,
          recyclableKg: 1,
          nonRecyclableKg: 1,
          requests: { $size: '$requestIds' },
        },
      },
    ]),
    RecyclingCenter.find().select('name area isActive').populate('area', 'name').lean(),
  ]);

  const requestsByMonth = new Map(monthlyRequests.map((row) => [row._id, row]));
  const revenueByMonth = new Map(monthlyRevenue.map((row) => [row._id, row]));
  const areaStats = new Map(areaRows.map((row) => [String(row._id), row]));
  const areaRevenue = new Map(areaRevenueRows.map((row) => [String(row._id), row.revenue]));
  const centerStats = new Map(centerRows.map((row) => [String(row._id), row]));

  return {
    cards: {
      totalCustomers: customers,
      totalOperators: operators,
      activeOperators,
      totalRequests: counts.ALL ?? 0,
      // Waiting for an admin to approve and assign an operator.
      pending: counts.REQUESTED ?? 0,
      scheduled: counts.SCHEDULED ?? 0,
      completed: counts.COMPLETED ?? 0,
      collectedKg: round2(collected[0]?.collectedKg ?? 0),
      recycledKg: recycling.recycledKg,
      revenue: round2(revenue[0]?.total ?? 0),
      payments: revenue[0]?.payments ?? 0,
    },
    statusCounts: counts,
    monthly: months.map((month) => ({
      month,
      requests: requestsByMonth.get(month)?.requests ?? 0,
      completed: requestsByMonth.get(month)?.completed ?? 0,
      revenue: round2(revenueByMonth.get(month)?.revenue ?? 0),
      payments: revenueByMonth.get(month)?.payments ?? 0,
    })),
    categories: categories.map((row) => ({
      category: row._id,
      name: row.name,
      collectedKg: round2(row.collectedKg),
      requests: row.requests,
      fees: round2(row.fees),
    })),
    recycling,
    // Every service area, including ones without requests yet; busiest first.
    areas: areas
      .map((area) => {
        const stats = areaStats.get(String(area._id));
        return {
          area: area._id,
          name: area.name,
          city: area.city,
          isActive: area.isActive,
          requests: stats?.requests ?? 0,
          completed: stats?.completed ?? 0,
          collectedKg: round2(stats?.collectedKg ?? 0),
          revenue: round2(areaRevenue.get(String(area._id)) ?? 0),
        };
      })
      .sort((a, b) => b.requests - a.requests || b.collectedKg - a.collectedKg),
    // Every recycling center with what operators have sent there; most received first.
    centers: centers
      .map((center) => {
        const stats = centerStats.get(String(center._id));
        const area = center.area as { name?: string } | null;
        return {
          center: center._id,
          name: center.name,
          areaName: area?.name ?? null,
          isActive: center.isActive,
          items: stats?.items ?? 0,
          requests: stats?.requests ?? 0,
          recyclableKg: round2(stats?.recyclableKg ?? 0),
          nonRecyclableKg: round2(stats?.nonRecyclableKg ?? 0),
        };
      })
      .sort((a, b) => b.recyclableKg - a.recyclableKg || a.name.localeCompare(b.name)),
  };
}
