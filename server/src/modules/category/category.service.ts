import { isValidObjectId, type QueryFilter, type Types } from 'mongoose';
import { deleteImage, uploadImageBuffer } from '../../config/cloudinary.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, skipFor } from '../../utils/response.js';
import { slugify } from '../../utils/slug.js';
import { activeFilter } from '../../utils/validation.js';
import { RecyclingCenter } from '../recyclingCenter/recyclingCenter.model.js';
import { CollectionRequest } from '../request/request.model.js';
import { Category, type CategoryDoc } from './category.model.js';
import type {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from './category.validation.js';

/** Fields anyone may see. Price history and audit fields stay private. */
const PUBLIC_FIELDS = 'name slug description image pricePerKg acceptedExamples';

const IMAGE_FOLDER = 'categories';

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

/** Active categories for the website and the pickup request form. */
export function listActiveCategories() {
  return Category.find({ isActive: true }).select(PUBLIC_FIELDS).sort({ name: 1 }).lean();
}

/** One active category by id or slug. */
export async function getActiveCategory(idOrSlug: string) {
  const filter = isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const category = await Category.findOne({ ...filter, isActive: true })
    .select(PUBLIC_FIELDS)
    .lean();

  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

/** How many pickup requests use each of the given categories. */
async function requestCounts(ids: Types.ObjectId[]) {
  if (ids.length === 0) return new Map<string, number>();
  const rows = await CollectionRequest.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { 'items.category': { $in: ids } } },
    { $unwind: '$items' },
    { $match: { 'items.category': { $in: ids } } },
    { $group: { _id: '$items.category', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

export async function listCategories(query: ListCategoriesQuery) {
  const { page, limit, search, status, sortBy, sortOrder } = query;

  const filter: QueryFilter<CategoryDoc> = { ...activeFilter(status) };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }, { acceptedExamples: pattern }];
  }

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .select('-priceHistory')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1, _id: 1 })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ]);

  const counts = await requestCounts(categories.map((category) => category._id));

  return {
    categories: categories.map((category) => ({
      ...category,
      requestCount: counts.get(String(category._id)) ?? 0,
    })),
    meta: paginationMeta(total, page, limit),
  };
}

export async function getCategory(id: string) {
  const category = await Category.findById(id)
    .populate('priceHistory.changedBy', 'name role')
    .populate('createdBy', 'name')
    .lean();
  if (!category) throw ApiError.notFound('Category not found');

  const counts = await requestCounts([category._id]);
  return { ...category, requestCount: counts.get(String(category._id)) ?? 0 };
}

/** Names are unique ignoring case and punctuation, because the slug is derived from them. */
async function assertNameAvailable(name: string, exceptId?: Types.ObjectId) {
  const slug = slugify(name);
  if (!slug) throw ApiError.badRequest('Category name must contain letters or numbers');

  const existing = await Category.findOne({
    $or: [{ slug }, { name: new RegExp(`^${escapeRegex(name)}$`, 'i') }],
    ...(exceptId && { _id: { $ne: exceptId } }),
  })
    .select('_id')
    .lean();
  if (existing) throw ApiError.conflict('A category with this name already exists');
  return slug;
}

export async function createCategory(
  input: CreateCategoryInput,
  file: Express.Multer.File | undefined,
  adminId: Types.ObjectId,
) {
  if (!file) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'image', message: 'Category image is required' },
    ]);
  }
  const slug = await assertNameAvailable(input.name);

  // Upload only after the cheap checks pass, and remove the image if saving fails.
  const image = await uploadImageBuffer(file.buffer, IMAGE_FOLDER);
  try {
    const category = await Category.create({
      ...input,
      slug,
      image: image.url,
      imagePublicId: image.publicId,
      priceHistory: [{ price: input.pricePerKg, changedBy: adminId, changedAt: new Date() }],
      createdBy: adminId,
    });
    return category.toObject();
  } catch (error) {
    await deleteImage(image.publicId);
    throw error;
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  file: Express.Multer.File | undefined,
  adminId: Types.ObjectId,
) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');

  if (input.name && input.name !== category.name) {
    category.slug = await assertNameAvailable(input.name, category._id);
    category.name = input.name;
  }
  if (input.description !== undefined) category.description = input.description;
  if (input.acceptedExamples !== undefined) category.acceptedExamples = input.acceptedExamples;
  if (input.isActive !== undefined) category.isActive = input.isActive;
  if (input.pricePerKg !== undefined && input.pricePerKg !== category.pricePerKg) {
    category.pricePerKg = input.pricePerKg;
    category.priceHistory.push({
      price: input.pricePerKg,
      changedBy: adminId,
      changedAt: new Date(),
    });
  }

  const oldPublicId = category.imagePublicId;
  const image = file ? await uploadImageBuffer(file.buffer, IMAGE_FOLDER) : null;
  if (image) {
    category.image = image.url;
    category.imagePublicId = image.publicId;
  }

  try {
    await category.save();
  } catch (error) {
    if (image) await deleteImage(image.publicId);
    throw error;
  }

  if (image && oldPublicId) await deleteImage(oldPublicId);
  return category.toObject();
}

export async function setCategoryStatus(id: string, isActive: boolean) {
  const category = await Category.findByIdAndUpdate(
    id,
    { isActive },
    { new: true, runValidators: true },
  )
    .select('-priceHistory')
    .lean();
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

/** Change the price per kg. Existing requests keep the price they were created with. */
export async function updateCategoryPrice(id: string, pricePerKg: number, adminId: Types.ObjectId) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  if (category.pricePerKg === pricePerKg) {
    throw ApiError.badRequest('The new price is the same as the current price');
  }

  category.pricePerKg = pricePerKg;
  category.priceHistory.push({ price: pricePerKg, changedBy: adminId, changedAt: new Date() });
  await category.save();
  return getCategory(id);
}

/** Only unused categories can be deleted; used ones must be deactivated to keep history intact. */
export async function deleteCategory(id: string) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');

  const used = await CollectionRequest.countDocuments({ 'items.category': category._id });
  if (used > 0) {
    throw ApiError.conflict(
      `This category is used by ${used} pickup request${used === 1 ? '' : 's'}. Deactivate it instead so existing records stay intact.`,
    );
  }

  await category.deleteOne();
  await RecyclingCenter.updateMany(
    { acceptedCategories: category._id },
    { $pull: { acceptedCategories: category._id } },
  );
  await deleteImage(category.imagePublicId);
}

/** Every category with its current price and the latest change, for the pricing page. */
export async function listPricing() {
  const categories = await Category.find()
    .select('name slug image isActive pricePerKg priceHistory')
    .populate('priceHistory.changedBy', 'name')
    .sort({ name: 1 })
    .collation({ locale: 'en' })
    .lean();

  return categories.map(({ priceHistory = [], ...category }) => {
    const last = priceHistory.at(-1);
    return {
      ...category,
      changeCount: Math.max(0, priceHistory.length - 1),
      previousPrice: priceHistory.at(-2)?.price ?? null,
      lastChangedAt: last?.changedAt ?? null,
      lastChangedBy: last?.changedBy ?? null,
    };
  });
}
