import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams, statusBody } from '../../utils/validation.js';
import * as centerService from './recyclingCenter.service.js';
import {
  activeCentersQuery,
  createCenterSchema,
  listCentersQuery,
  updateCenterSchema,
} from './recyclingCenter.validation.js';

export const listActive: RequestHandler = async (req, res) => {
  const { category } = activeCentersQuery.parse(req.query);
  const centers = await centerService.listActiveCenters(category);
  sendResponse(res, { message: 'Recycling centers fetched', data: centers });
};

export const list: RequestHandler = async (req, res) => {
  const query = listCentersQuery.parse(req.query);
  const { centers, meta } = await centerService.listCenters(query);
  sendResponse(res, { message: 'Recycling centers fetched', data: centers, meta });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const center = await centerService.getCenter(id);
  sendResponse(res, { message: 'Recycling center fetched', data: center });
};

export const create: RequestHandler = async (req, res) => {
  const input = createCenterSchema.parse(req.body);
  const center = await centerService.createCenter(input);
  sendResponse(res, { statusCode: 201, message: 'Recycling center created', data: center });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = updateCenterSchema.parse(req.body);
  const center = await centerService.updateCenter(id, input);
  sendResponse(res, { message: 'Recycling center updated', data: center });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isActive } = statusBody.parse(req.body);
  const center = await centerService.setCenterStatus(id, isActive);
  sendResponse(res, {
    message: isActive ? 'Recycling center activated' : 'Recycling center deactivated',
    data: center,
  });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  await centerService.deleteCenter(id);
  sendResponse(res, { message: 'Recycling center deleted' });
};
