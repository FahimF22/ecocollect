import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams, statusBody } from '../../utils/validation.js';
import * as areaService from './area.service.js';
import { createAreaSchema, listAreasQuery, updateAreaSchema } from './area.validation.js';

// Public ---------------------------------------------------------------------

export const listActive: RequestHandler = async (_req, res) => {
  const areas = await areaService.listActiveAreas();
  sendResponse(res, { message: 'Service areas fetched', data: areas });
};

// Admin ----------------------------------------------------------------------

export const list: RequestHandler = async (req, res) => {
  const query = listAreasQuery.parse(req.query);
  const { areas, meta } = await areaService.listAreas(query);
  sendResponse(res, { message: 'Service areas fetched', data: areas, meta });
};

export const cities: RequestHandler = async (_req, res) => {
  const data = await areaService.listCities();
  sendResponse(res, { message: 'Cities fetched', data });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const area = await areaService.getArea(id);
  sendResponse(res, { message: 'Service area fetched', data: area });
};

export const create: RequestHandler = async (req, res) => {
  const input = createAreaSchema.parse(req.body);
  const area = await areaService.createArea(input);
  sendResponse(res, { statusCode: 201, message: 'Service area created', data: area });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = updateAreaSchema.parse(req.body);
  const area = await areaService.updateArea(id, input);
  sendResponse(res, { message: 'Service area updated', data: area });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isActive } = statusBody.parse(req.body);
  const area = await areaService.setAreaStatus(id, isActive);
  sendResponse(res, {
    message: isActive ? 'Service area activated' : 'Service area deactivated',
    data: area,
  });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  await areaService.deleteArea(id);
  sendResponse(res, { message: 'Service area deleted' });
};
