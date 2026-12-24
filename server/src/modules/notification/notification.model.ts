import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { NOTIFICATION_TYPES } from '../../constants/index.js';

/** In-app notification for one user (the client polls for new ones). */
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, default: 'SYSTEM' },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    /** Optional in-app path to open, e.g. `/dashboard/requests/<id>`. */
    link: { type: String },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema>;
export type NotificationDocument = HydratedDocument<NotificationDoc>;

export const Notification = model('Notification', notificationSchema);
