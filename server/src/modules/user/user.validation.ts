import { z } from 'zod';
import { mobilePhone, objectId, personName } from '../../utils/validation.js';

/**
 * Fields users may change about themselves. strictObject rejects anything else,
 * so role, email or isActive can never be changed through this endpoint.
 */
export const updateProfileSchema = z.strictObject(
  {
    name: personName.optional(),
    phone: mobilePhone.optional(),
    address: z.string().trim().max(250, 'Address must be at most 250 characters').optional(),
    area: objectId.nullable().optional(),
    image: z.url('Invalid image URL').nullable().optional(),
  },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys' ? `You cannot change ${issue.keys.join(', ')}` : undefined,
  },
);

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
