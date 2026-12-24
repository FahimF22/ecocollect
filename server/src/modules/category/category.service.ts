import { isValidObjectId } from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { Category } from './category.model.js';

/** Fields anyone may see. Price history and audit fields stay private. */
const PUBLIC_FIELDS = 'name slug description image pricePerKg acceptedExamples';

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
