import { z } from 'zod';
import {
  activeStatusFilter,
  formBoolean,
  paginationQuery,
  textList,
} from '../../utils/validation.js';

const name = z
  .string({ error: 'Category name is required' })
  .trim()
  .min(2, 'Category name must be at least 2 characters')
  .max(60, 'Category name must be at most 60 characters');

const description = z
  .string({ error: 'Description is required' })
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(600, 'Description must be at most 600 characters');

/** BDT per kg. Coerced because multipart form fields arrive as strings. */
export const price = z.coerce
  .number({ error: 'Price must be a number' })
  .positive('Price must be greater than 0')
  .max(100_000, 'Price is too high')
  .transform((value) => Math.round(value * 100) / 100);

const acceptedExamples = textList(15, 60);

export const createCategorySchema = z.object({
  name,
  description,
  pricePerKg: price,
  acceptedExamples: acceptedExamples.default([]),
  isActive: formBoolean.default(true),
});

export const updateCategorySchema = z.object({
  name: name.optional(),
  description: description.optional(),
  pricePerKg: price.optional(),
  acceptedExamples: acceptedExamples.optional(),
  isActive: formBoolean.optional(),
});

export const priceSchema = z.object({ pricePerKg: price });

export const listCategoriesQuery = paginationQuery.extend({
  status: activeStatusFilter,
  sortBy: z.enum(['name', 'pricePerKg', 'createdAt', 'updatedAt']).default('name'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.infer<typeof listCategoriesQuery>;
