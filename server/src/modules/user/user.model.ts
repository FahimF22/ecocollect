import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { ROLES } from '../../constants/index.js';

/**
 * Users are created and authenticated by Better Auth (Next.js app), which stores
 * them in the `user` collection. This model reads the same documents and adds the
 * fields the API manages: role, phone, active flag, service area and address.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },
    image: { type: String, default: null },
    role: { type: String, enum: ROLES, default: 'customer', index: true },
    phone: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    /** Operator: the area they serve. Customer: their default pickup area. */
    area: { type: Schema.Types.ObjectId, ref: 'Area', default: null },
    address: { type: String, trim: true, maxlength: 250 },
  },
  // No __v: documents must keep the exact shape Better Auth writes.
  { collection: 'user', timestamps: true, versionKey: false },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserDoc>;

export const User = model('User', userSchema);
