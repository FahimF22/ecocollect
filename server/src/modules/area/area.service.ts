import type { QueryFilter, Types } from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { activeFilter } from '../../utils/validation.js';
import { RecyclingCenter } from '../recyclingCenter/recyclingCenter.model.js';
import { CollectionRequest } from '../request/request.model.js';
import { User } from '../user/user.model.js';
import { Area, type AreaDoc } from './area.model.js';
import type { CreateAreaInput, ListAreasQuery, UpdateAreaInput } from './area.validation.js';

/** Area names compare case-insensitively within a city (matches the unique index). */
const CASE_INSENSITIVE = { locale: 'en', strength: 2 } as const;

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

/** Active service areas for dropdowns and the website, grouped naturally by city. */
export function listActiveAreas() {
  return Area.find({ isActive: true })
    .select('name city description')
    .sort({ city: 1, name: 1 })
    .collation({ locale: 'en' })
    .lean();
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

/** Operators serving, and requests picked up in, each of the given areas. */
async function usageCounts(ids: Types.ObjectId[]) {
  if (ids.length === 0) return { operators: new Map(), requests: new Map() };

  const [operators, requests] = await Promise.all([
    User.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { role: 'operator', area: { $in: ids } } },
      { $group: { _id: '$area', count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { 'pickup.area': { $in: ids } } },
      { $group: { _id: '$pickup.area', count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows: { _id: Types.ObjectId; count: number }[]) =>
    new Map(rows.map((row) => [String(row._id), row.count]));
  return { operators: toMap(operators), requests: toMap(requests) };
}

export async function listAreas(query: ListAreasQuery) {
  const { page, limit, search, status, city, sortBy, sortOrder } = query;

  const filter: QueryFilter<AreaDoc> = { ...activeFilter(status) };
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { city: pattern }, { description: pattern }];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const sort: Record<string, 1 | -1> =
    sortBy === 'city' ? { city: direction, name: 1 } : { [sortBy]: direction };

  const [areas, total] = await Promise.all([
    Area.find(filter)
      .sort({ ...sort, _id: 1 })
      .collation({ locale: 'en' })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    Area.countDocuments(filter),
  ]);

  const usage = await usageCounts(areas.map((area) => area._id));

  return {
    areas: areas.map((area) => ({
      ...area,
      operatorCount: usage.operators.get(String(area._id)) ?? 0,
      requestCount: usage.requests.get(String(area._id)) ?? 0,
    })),
    meta: paginationMeta(total, page, limit),
  };
}

/** Distinct city names, for the admin filter dropdown. */
export async function listCities() {
  const cities = await Area.distinct('city');
  return cities.sort((a, b) => a.localeCompare(b));
}

export async function getArea(id: string) {
  const area = await Area.findById(id).lean();
  if (!area) throw ApiError.notFound('Service area not found');
  const usage = await usageCounts([area._id]);
  return {
    ...area,
    operatorCount: usage.operators.get(String(area._id)) ?? 0,
    requestCount: usage.requests.get(String(area._id)) ?? 0,
  };
}

async function assertUnique(name: string, city: string, exceptId?: Types.ObjectId) {
  const existing = await Area.findOne({ name, city, ...(exceptId && { _id: { $ne: exceptId } }) })
    .collation(CASE_INSENSITIVE)
    .select('_id')
    .lean();
  if (existing) throw ApiError.conflict(`${name} already exists in ${city}`);
}

export async function createArea(input: CreateAreaInput) {
  await assertUnique(input.name, input.city);
  const area = await Area.create(input);
  return area.toObject();
}

export async function updateArea(id: string, input: UpdateAreaInput) {
  const area = await Area.findById(id);
  if (!area) throw ApiError.notFound('Service area not found');

  const name = input.name ?? area.name;
  const city = input.city ?? area.city;
  if (name !== area.name || city !== area.city) await assertUnique(name, city, area._id);

  area.set(input);
  await area.save();
  return area.toObject();
}

export async function setAreaStatus(id: string, isActive: boolean) {
  const area = await Area.findByIdAndUpdate(id, { isActive }, { new: true }).lean();
  if (!area) throw ApiError.notFound('Service area not found');
  return area;
}

/** Areas that requests or users point to can only be deactivated. */
export async function deleteArea(id: string) {
  const area = await Area.findById(id);
  if (!area) throw ApiError.notFound('Service area not found');

  const [requests, users] = await Promise.all([
    CollectionRequest.countDocuments({ 'pickup.area': area._id }),
    User.countDocuments({ area: area._id }),
  ]);
  if (requests > 0 || users > 0) {
    const reasons = [
      requests > 0 && `${requests} pickup request${requests === 1 ? '' : 's'}`,
      users > 0 && `${users} user${users === 1 ? '' : 's'}`,
    ].filter(Boolean);
    throw ApiError.conflict(
      `This area is linked to ${reasons.join(' and ')}. Deactivate it instead so existing records stay intact.`,
    );
  }

  await area.deleteOne();
  await RecyclingCenter.updateMany({ area: area._id }, { $set: { area: null } });
}
