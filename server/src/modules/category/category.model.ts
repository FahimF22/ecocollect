import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

const priceChangeSchema = new Schema(
  {
    price: { type: Number, required: true, min: 0 },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const categorySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 600 },
    image: { type: String, required: true },
    imagePublicId: { type: String },
    /** Current price in BDT per kg. Requests copy it when they are created. */
    pricePerKg: { type: Number, required: true, min: 0 },
    acceptedExamples: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    priceHistory: { type: [priceChangeSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export type CategoryDoc = InferSchemaType<typeof categorySchema>;
export type CategoryDocument = HydratedDocument<CategoryDoc>;

export const Category = model('Category', categorySchema);
