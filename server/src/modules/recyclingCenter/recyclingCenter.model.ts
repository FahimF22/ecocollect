import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

/** A facility where collected waste is sent for recycling. */
const recyclingCenterSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    area: { type: Schema.Types.ObjectId, ref: 'Area', default: null },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    /** Categories this center processes. Empty means it accepts every category. */
    acceptedCategories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    /** Monthly processing capacity in kg, for reference. */
    capacityKg: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export type RecyclingCenterDoc = InferSchemaType<typeof recyclingCenterSchema>;
export type RecyclingCenterDocument = HydratedDocument<RecyclingCenterDoc>;

export const RecyclingCenter = model('RecyclingCenter', recyclingCenterSchema);
