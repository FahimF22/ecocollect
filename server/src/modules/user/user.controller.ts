import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import * as userService from './user.service.js';
import { updateProfileSchema } from './user.validation.js';

export const getMe: RequestHandler = async (req, res) => {
  const profile = await userService.getProfile(req.user!.id);
  sendResponse(res, { message: 'Profile fetched', data: profile });
};

export const updateMe: RequestHandler = async (req, res) => {
  const input = updateProfileSchema.parse(req.body ?? {});
  const profile = await userService.updateProfile(req.user!.id, input);
  sendResponse(res, { message: 'Profile updated', data: profile });
};
