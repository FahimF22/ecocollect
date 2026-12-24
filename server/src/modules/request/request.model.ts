import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import {
  PAYMENT_STATUSES,
  PROCESSING_STATUSES,
  REQUEST_STATUSES,
  ROLES,
  TIME_SLOTS,
} from '../../constants/index.js';

/**
 * One waste category inside a request. Name, image and unit price are copied from
 * the category when the request is created, so later price or category changes
 * never alter existing requests.
 */
const requestItemSchema = new Schema({
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  categoryName: { type: String, required: true },
  categoryImage: { type: String },
  /** BDT per kg at the moment the request was submitted. */
  unitPrice: { type: Number, required: true, min: 0 },
  estimatedWeight: { type: Number, required: true, min: 0.1 },
  description: { type: String, trim: true, maxlength: 500 },
  image: { type: String },

  // Filled in by the operator at collection time
  actualWeight: { type: Number, min: 0 },

  // Filled in by the operator after payment (recycling processing)
  recyclableWeight: { type: Number, min: 0 },
  nonRecyclableWeight: { type: Number, min: 0 },
  recyclingCenter: { type: Schema.Types.ObjectId, ref: 'RecyclingCenter', default: null },
  recyclingCenterName: { type: String },
  processingStatus: { type: String, enum: PROCESSING_STATUSES, default: 'PENDING' },
  processingNotes: { type: String, trim: true, maxlength: 500 },
  processedAt: { type: Date },
});

const timelineEntrySchema = new Schema(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    note: { type: String, trim: true },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    byRole: { type: String, enum: [...ROLES, 'system'] },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const collectionRequestSchema = new Schema(
  {
    requestNo: { type: String, required: true, unique: true },

    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    /** Contact details at submission time, so the request stays readable on its own. */
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String },
    },

    items: {
      type: [requestItemSchema],
      validate: [(items: unknown[]) => items.length > 0, 'At least one category is required'],
    },

    pickup: {
      address: { type: String, required: true, trim: true, maxlength: 250 },
      area: { type: Schema.Types.ObjectId, ref: 'Area', required: true },
      areaName: { type: String, required: true },
      city: { type: String, required: true },
      preferredDate: { type: Date, required: true },
      timeSlot: { type: String, enum: TIME_SLOTS, required: true },
      instructions: { type: String, trim: true, maxlength: 500 },
    },

    operator: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },

    /** Confirmed by the operator. */
    schedule: {
      date: { type: Date },
      timeSlot: { type: String, enum: TIME_SLOTS },
      confirmedAt: { type: Date },
    },

    collectionDetails: {
      collectedAt: { type: Date },
      proofImage: { type: String },
      notes: { type: String, trim: true, maxlength: 1000 },
    },

    totalEstimatedWeight: { type: Number, required: true, min: 0 },
    totalActualWeight: { type: Number, min: 0 },
    totalRecyclableWeight: { type: Number, min: 0 },
    totalNonRecyclableWeight: { type: Number, min: 0 },

    /** Sum(estimated kg × unit price) — shown before collection. */
    estimatedFee: { type: Number, required: true, min: 0 },
    /** Sum(actual kg × unit price) — calculated only by the backend. */
    finalFee: { type: Number, min: 0 },

    status: { type: String, enum: REQUEST_STATUSES, default: 'REQUESTED', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'UNPAID', index: true },

    rejectionReason: { type: String, trim: true, maxlength: 500 },
    cancellationReason: { type: String, trim: true, maxlength: 500 },
    adminNotes: { type: String, trim: true, maxlength: 1000 },

    approvedAt: { type: Date },
    billedAt: { type: Date },
    paidAt: { type: Date },
    completedAt: { type: Date },

    timeline: { type: [timelineEntrySchema], default: [] },

    /** Short lock while a Stripe Checkout page is being opened for this request. */
    checkoutLockedUntil: { type: Date, select: false },
  },
  {
    timestamps: true,
    // Two people acting on the same request at once (e.g. a customer cancelling
    // while an admin approves) makes the second save fail instead of overwriting.
    optimisticConcurrency: true,
  },
);

collectionRequestSchema.index({ customer: 1, createdAt: -1 });
collectionRequestSchema.index({ operator: 1, status: 1 });
collectionRequestSchema.index({ createdAt: -1 });

export type CollectionRequestDoc = InferSchemaType<typeof collectionRequestSchema>;
export type CollectionRequestDocument = HydratedDocument<CollectionRequestDoc>;

export const CollectionRequest = model('CollectionRequest', collectionRequestSchema);
