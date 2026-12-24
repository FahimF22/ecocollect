import { z } from 'zod';
import { activeStatusFilter, paginationQuery } from '../../utils/validation.js';

const name = z
  .string({ error: 'Area name is required' })
  .trim()
  .min(2, 'Area name must be at least 2 characters')
  .max(80, 'Area name must be at most 80 characters');

const city = z
  .string({ error: 'City is required' })
  .trim()
  .min(2, 'City must be at least 2 characters')
  .max(80, 'City must be at most 80 characters');

const description = z.string().trim().max(400, 'Description must be at most 400 characters');

export const createAreaSchema = z.object({
  name,
  city,
  description: description.default(''),
  isActive: z.boolean().default(true),
});

export const updateAreaSchema = z.object({
  name: name.optional(),
  city: city.optional(),
  description: description.optional(),
  isActive: z.boolean().optional(),
});

export const listAreasQuery = paginationQuery.extend({
  status: activeStatusFilter,
  city: z.string().trim().max(80).optional(),
  sortBy: z.enum(['name', 'city', 'createdAt']).default('city'),
});

export type CreateAreaInput = z.infer<typeof createAreaSchema>;
export type UpdateAreaInput = z.infer<typeof updateAreaSchema>;
export type ListAreasQuery = z.infer<typeof listAreasQuery>;
