import type { RequestHandler } from 'express';
import { z } from 'zod';
import { sendResponse } from '../../utils/response.js';
import { idParams, queryBoolean } from '../../utils/validation.js';
import * as notificationService from './notification.service.js';

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  unread: queryBoolean.optional(),
});

export const list: RequestHandler = async (req, res) => {
  const query = listQuery.parse(req.query);
  const { notifications, unreadCount, meta } = await notificationService.listNotifications(
    req.user!._id,
    query,
  );
  sendResponse(res, {
    message: 'Notifications fetched',
    data: { notifications, unreadCount },
    meta,
  });
};

export const unreadCount: RequestHandler = async (req, res) => {
  const count = await notificationService.countUnread(req.user!._id);
  sendResponse(res, { message: 'Unread count fetched', data: { count } });
};

export const markRead: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const notification = await notificationService.markRead(req.user!._id, id);
  sendResponse(res, { message: 'Notification marked as read', data: notification });
};

export const markAllRead: RequestHandler = async (req, res) => {
  const updated = await notificationService.markAllRead(req.user!._id);
  sendResponse(res, { message: 'All notifications marked as read', data: { updated } });
};
