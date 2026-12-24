import type { Types } from 'mongoose';
import type { AuthUser } from '../middlewares/auth.js';
import { ApiError } from './ApiError.js';

type Id = Types.ObjectId | string | null | undefined;

export const sameId = (a: Id, b: Id) => a != null && b != null && String(a) === String(b);

/**
 * Throw 404 unless `user` owns the record (or is an admin when `allowAdmin`).
 * A 404 instead of 403 keeps other users' record ids from being confirmed.
 */
export function assertOwnership(
  ownerId: Id,
  user: AuthUser,
  { allowAdmin = true, resource = 'Record' }: { allowAdmin?: boolean; resource?: string } = {},
) {
  if (allowAdmin && user.role === 'admin') return;
  if (!sameId(ownerId, user._id)) throw ApiError.notFound(`${resource} not found`);
}
