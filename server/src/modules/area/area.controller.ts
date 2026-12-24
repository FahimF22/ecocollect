import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import * as areaService from './area.service.js';

export const listActive: RequestHandler = async (_req, res) => {
  const areas = await areaService.listActiveAreas();
  sendResponse(res, { message: 'Service areas fetched', data: areas });
};
