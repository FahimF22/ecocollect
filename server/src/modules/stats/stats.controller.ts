import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import * as statsService from './stats.service.js';

export const publicOverview: RequestHandler = async (_req, res) => {
  const overview = await statsService.getPublicOverview();
  sendResponse(res, { message: 'Platform impact fetched', data: overview });
};
