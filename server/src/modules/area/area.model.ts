import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

/** A service area customers can pick from a dropdown (never typed manually). */
const areaSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    /** City or district the area belongs to. */
    city: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

// The same area name can exist in two cities, but not twice in one city.
areaSchema.index({ name: 1, city: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export type AreaDoc = InferSchemaType<typeof areaSchema>;
export type AreaDocument = HydratedDocument<AreaDoc>;

export const Area = model('Area', areaSchema);
