import type { Types } from 'mongoose';
import type { NotificationType } from '../../constants/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { paginationMeta, skipFor } from '../../utils/response.js';
import { User } from '../user/user.model.js';
import { Notification } from './notification.model.js';

type UserRef = Types.ObjectId | string | null | undefined;

export interface NotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  /** In-app path to open, e.g. `/dashboard/requests/<id>`. */
  link?: string;
}

/**
 * Send an in-app notification to one or more users. Failures are logged and
 * swallowed: a notification must never undo the action that triggered it.
 */
export async function notify(users: UserRef | UserRef[], payload: NotificationPayload) {
  const recipients = [...new Set((Array.isArray(users) ? users : [users]).filter(Boolean))].map(
    String,
  );
  if (recipients.length === 0) return;

  try {
    await Notification.insertMany(recipients.map((user) => ({ user, ...payload })));
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
}

/** Notify every active admin (e.g. about a new pickup request or payment). */
export async function notifyAdmins(payload: NotificationPayload) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  await notify(
    admins.map((admin) => admin._id),
    payload,
  );
}

export async function listNotifications(
  userId: Types.ObjectId,
  { page, limit, unread }: { page: number; limit: number; unread?: boolean },
) {
  const filter = { user: userId, ...(unread && { isRead: false }) };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipFor(page, limit))
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);
  return { notifications, unreadCount, meta: paginationMeta(total, page, limit) };
}

export const countUnread = (userId: Types.ObjectId) =>
  Notification.countDocuments({ user: userId, isRead: false });

/** Users can only mark their own notifications; anything else looks like it doesn't exist. */
export async function markRead(userId: Types.ObjectId, id: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, user: userId },
    { isRead: true, readAt: new Date() },
    { new: true },
  ).lean();
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}

export async function markAllRead(userId: Types.ObjectId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() },
  );
  return result.modifiedCount;
}
