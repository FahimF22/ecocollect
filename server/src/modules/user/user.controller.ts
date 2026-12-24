import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import * as userService from './user.service.js';

export const getMe: RequestHandler = async (req, res) => {
  const user = await userService.getProfile(req.user!.id);
  sendResponse(res, { message: 'Profile fetched', data: user });
};
