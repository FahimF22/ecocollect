import { Types, type QueryFilter } from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { activeFilter } from '../../utils/validation.js';
import { Area } from '../area/area.model.js';
import { Category } from '../category/category.model.js';
import { CollectionRequest } from '../request/request.model.js';
import { RecyclingCenter, type RecyclingCenterDoc } from './recyclingCenter.model.js';
import type {
  CreateCenterInput,
  ListCentersQuery,
  UpdateCenterInput,
} from './recyclingCenter.validation.js';

interface CenterUsage {
  processedItems: number;
  recycledKg: number;
}

/** How much recycling has been recorded at each of the given centers. */
async function usageFor(ids: Types.ObjectId[]) {
  if (ids.length === 0) return new Map<string, CenterUsage>();
  const rows = await CollectionRequest.aggregate<{ _id: Types.ObjectId } & CenterUsage>([
    { $match: { 'items.recyclingCenter': { $in: ids } } },
    { $unwind: '$items' },
    { $match: { 'items.recyclingCenter': { $in: ids } } },
    {
      $group: {
        _id: '$items.recyclingCenter',
        processedItems: { $sum: 1 },
        recycledKg: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
      },
    },
  ]);
  return new Map(
    rows.map((row) => [
      String(row._id),
      { processedItems: row.processedItems, recycledKg: Math.round(row.recycledKg * 100) / 100 },
    ]),
  );
}

const EMPTY_USAGE: CenterUsage = { processedItems: 0, recycledKg: 0 };

export async function listCenters(query: ListCentersQuery) {
  const { page, limit, search, status, area, category, sortBy, sortOrder } = query;

  const filter: QueryFilter<RecyclingCenterDoc> = { ...activeFilter(status) };
  if (area) filter.area = new Types.ObjectId(area);
  // A center with no categories listed accepts every category.
  if (category) {
    filter.$and = [
      {
        $or: [
          { acceptedCategories: new Types.ObjectId(category) },
          { acceptedCategories: { $size: 0 } },
        ],
      },
    ];
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { address: pattern }, { email: pattern }];
  }

  const [centers, total] = await Promise.all([
    RecyclingCenter.find(filter)
      .populate('area', 'name city')
      .populate('acceptedCategories', 'name slug isActive')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1, _id: 1 })
      .collation({ locale: 'en' })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    RecyclingCenter.countDocuments(filter),
  ]);

  const usage = await usageFor(centers.map((center) => center._id));

  return {
    centers: centers.map((center) => ({
      ...center,
      ...(usage.get(String(center._id)) ?? EMPTY_USAGE),
    })),
    meta: paginationMeta(total, page, limit),
  };
}

export async function getCenter(id: string) {
  const center = await RecyclingCenter.findById(id)
    .populate('area', 'name city')
    .populate('acceptedCategories', 'name slug isActive')
    .lean();
  if (!center) throw ApiError.notFound('Recycling center not found');
  const usage = await usageFor([center._id]);
  return { ...center, ...(usage.get(String(center._id)) ?? EMPTY_USAGE) };
}

/** Active centers for the operator's recycling form, optionally for one category. */
export function listActiveCenters(category?: string) {
  const filter: QueryFilter<RecyclingCenterDoc> = { isActive: true };
  if (category) {
    filter.$or = [
      { acceptedCategories: new Types.ObjectId(category) },
      { acceptedCategories: { $size: 0 } },
    ];
  }
  return RecyclingCenter.find(filter)
    .select('name address area acceptedCategories')
    .populate('area', 'name city')
    .sort({ name: 1 })
    .lean();
}

/** Referenced area and categories must exist. */
async function assertReferences(input: { area?: string | null; acceptedCategories?: string[] }) {
  if (input.area && !(await Area.exists({ _id: input.area }))) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'area', message: 'Selected area does not exist' },
    ]);
  }
  if (input.acceptedCategories?.length) {
    const unique = [...new Set(input.acceptedCategories)];
    const found = await Category.countDocuments({ _id: { $in: unique } });
    if (found !== unique.length) {
      throw ApiError.badRequest('Validation failed', [
        { field: 'acceptedCategories', message: 'One or more selected categories do not exist' },
      ]);
    }
    input.acceptedCategories = unique;
  }
}

async function assertNameAvailable(name: string, exceptId?: Types.ObjectId) {
  const existing = await RecyclingCenter.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    ...(exceptId && { _id: { $ne: exceptId } }),
  })
    .select('_id')
    .lean();
  if (existing) throw ApiError.conflict('A recycling center with this name already exists');
}

export async function createCenter(input: CreateCenterInput) {
  await assertNameAvailable(input.name);
  await assertReferences(input);
  const center = await RecyclingCenter.create(input);
  return getCenter(String(center._id));
}

export async function updateCenter(id: string, input: UpdateCenterInput) {
  const center = await RecyclingCenter.findById(id);
  if (!center) throw ApiError.notFound('Recycling center not found');

  if (input.name && input.name !== center.name) await assertNameAvailable(input.name, center._id);
  await assertReferences(input);

  center.set(input);
  await center.save();
  return getCenter(id);
}

export async function setCenterStatus(id: string, isActive: boolean) {
  const center = await RecyclingCenter.findByIdAndUpdate(id, { isActive }, { new: true }).lean();
  if (!center) throw ApiError.notFound('Recycling center not found');
  return center;
}

/** Centers with recorded recycling can only be deactivated. */
export async function deleteCenter(id: string) {
  const center = await RecyclingCenter.findById(id);
  if (!center) throw ApiError.notFound('Recycling center not found');

  const used = await CollectionRequest.countDocuments({ 'items.recyclingCenter': center._id });
  if (used > 0) {
    throw ApiError.conflict(
      `Recycling has been recorded at this center for ${used} request${used === 1 ? '' : 's'}. Deactivate it instead so existing records stay intact.`,
    );
  }
  await center.deleteOne();
}
