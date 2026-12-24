import { deleteImage, isOwnImageUrl } from '../../config/cloudinary.js';
import { ApiError } from '../../utils/ApiError.js';
import { Area } from '../area/area.model.js';
import { User } from './user.model.js';
import type { UpdateProfileInput } from './user.validation.js';

const PROFILE_FIELDS = 'name email emailVerified image role phone area address isActive createdAt';

export async function getProfile(userId: string) {
  const user = await User.findById(userId)
    .select(PROFILE_FIELDS)
    .populate('area', 'name city isActive')
    .lean();

  if (!user) throw ApiError.notFound('User not found');
  return user;
}

const fieldError = (field: string, message: string) =>
  ApiError.badRequest('Validation failed', [{ field, message }]);

/** Cloudinary public id from a delivery URL, e.g. `ecocollect/avatars/abc`. */
const publicIdFromUrl = (url: string) =>
  url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i)?.[1] ?? null;

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  // Operators' service areas are managed by admins.
  if (input.area !== undefined && user.role === 'operator') {
    throw fieldError('area', 'Your service area is assigned by an admin');
  }
  if (input.area && !(await Area.exists({ _id: input.area, isActive: true }))) {
    throw fieldError('area', 'Choose an active service area');
  }
  if (input.image && !isOwnImageUrl(input.image, 'avatars')) {
    throw fieldError('image', 'Upload your photo through EcoCollect');
  }

  const previousImage = user.image;
  user.set(input);
  await user.save();

  // Remove the old uploaded avatar (Google profile photos are left alone).
  if (input.image !== undefined && previousImage && previousImage !== input.image) {
    if (isOwnImageUrl(previousImage, 'avatars')) await deleteImage(publicIdFromUrl(previousImage));
  }

  return getProfile(userId);
}
