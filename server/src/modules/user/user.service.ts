import { ApiError } from '../../utils/ApiError.js';
import { User } from './user.model.js';

const PROFILE_FIELDS = 'name email emailVerified image role phone area address isActive createdAt';

export async function getProfile(userId: string) {
  const user = await User.findById(userId)
    .select(PROFILE_FIELDS)
    .populate('area', 'name city isActive')
    .lean();

  if (!user) throw ApiError.notFound('User not found');
  return user;
}
