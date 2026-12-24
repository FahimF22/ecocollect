import { z } from 'zod';
import {
  activeStatusFilter,
  emailAddress,
  mobilePhone,
  objectId,
  paginationQuery,
  password,
  personName,
} from '../../utils/validation.js';

export const createOperatorSchema = z.object({
  name: personName,
  email: emailAddress,
  phone: mobilePhone,
  password,
  area: objectId.nullable().optional().default(null),
});

export const updateOperatorSchema = z.object({
  name: personName.optional(),
  email: emailAddress.optional(),
  phone: mobilePhone.optional(),
  area: objectId.nullable().optional(),
});

export const resetPasswordSchema = z.object({ password });

export const listOperatorsQuery = paginationQuery.extend({
  status: activeStatusFilter,
  area: objectId.optional(),
  sortBy: z.enum(['name', 'createdAt']).default('createdAt'),
});

export type CreateOperatorInput = z.infer<typeof createOperatorSchema>;
export type UpdateOperatorInput = z.infer<typeof updateOperatorSchema>;
export type ListOperatorsQuery = z.infer<typeof listOperatorsQuery>;
