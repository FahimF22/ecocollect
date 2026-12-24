import { z } from 'zod';
import { activeStatusFilter, objectId, paginationQuery } from '../../utils/validation.js';

const name = z
  .string({ error: 'Center name is required' })
  .trim()
  .min(2, 'Center name must be at least 2 characters')
  .max(100, 'Center name must be at most 100 characters');

const address = z
  .string({ error: 'Address is required' })
  .trim()
  .min(5, 'Address must be at least 5 characters')
  .max(250, 'Address must be at most 250 characters');

/** Landlines are allowed too, so this is looser than the mobile-number rule. */
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{6,20}$/, 'Enter a valid phone number')
  .or(z.literal(''));

const email = z.email('Enter a valid email address').trim().toLowerCase().or(z.literal(''));

const fields = {
  name,
  address,
  area: objectId.nullable(),
  phone,
  email,
  description: z.string().trim().max(400, 'Description must be at most 400 characters'),
  acceptedCategories: z.array(objectId).max(50),
  capacityKg: z.number().min(0, 'Capacity cannot be negative').max(10_000_000).nullable(),
  isActive: z.boolean(),
};

export const createCenterSchema = z.object({
  name: fields.name,
  address: fields.address,
  area: fields.area.optional().default(null),
  phone: fields.phone.optional().default(''),
  email: fields.email.optional().default(''),
  description: fields.description.optional().default(''),
  acceptedCategories: fields.acceptedCategories.optional().default([]),
  capacityKg: fields.capacityKg.optional().default(null),
  isActive: fields.isActive.optional().default(true),
});

export const updateCenterSchema = z.object({
  name: fields.name.optional(),
  address: fields.address.optional(),
  area: fields.area.optional(),
  phone: fields.phone.optional(),
  email: fields.email.optional(),
  description: fields.description.optional(),
  acceptedCategories: fields.acceptedCategories.optional(),
  capacityKg: fields.capacityKg.optional(),
  isActive: fields.isActive.optional(),
});

export const listCentersQuery = paginationQuery.extend({
  status: activeStatusFilter,
  area: objectId.optional(),
  category: objectId.optional(),
  sortBy: z.enum(['name', 'createdAt', 'capacityKg']).default('name'),
});

export const activeCentersQuery = z.object({ category: objectId.optional() });

export type CreateCenterInput = z.infer<typeof createCenterSchema>;
export type UpdateCenterInput = z.infer<typeof updateCenterSchema>;
export type ListCentersQuery = z.infer<typeof listCentersQuery>;
