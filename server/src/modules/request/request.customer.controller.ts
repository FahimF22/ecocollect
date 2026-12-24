import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams } from '../../utils/validation.js';
import * as customerService from './request.customer.service.js';
import {
  cancelRequestSchema,
  createRequestSchema,
  listRequestsQuery,
} from './request.validation.js';

export const create: RequestHandler = async (req, res) => {
  const input = createRequestSchema.parse(req.body);
  const request = await customerService.createRequest(req.user!, input);
  sendResponse(res, { statusCode: 201, message: 'Pickup request submitted', data: request });
};

export const listMine: RequestHandler = async (req, res) => {
  const query = listRequestsQuery.parse(req.query);
  const { requests, meta } = await customerService.listMyRequests(req.user!._id, query);
  sendResponse(res, { message: 'Requests fetched', data: requests, meta });
};

export const statusCounts: RequestHandler = async (req, res) => {
  const counts = await customerService.myStatusCounts(req.user!._id);
  sendResponse(res, { message: 'Status counts fetched', data: counts });
};

export const summary: RequestHandler = async (req, res) => {
  const data = await customerService.customerSummary(req.user!._id);
  sendResponse(res, { message: 'Dashboard summary fetched', data });
};

export const getMine: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const request = await customerService.getMyRequest(req.user!._id, id);
  sendResponse(res, { message: 'Request fetched', data: request });
};

export const cancel: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { reason } = cancelRequestSchema.parse(req.body ?? {});
  const request = await customerService.cancelMyRequest(req.user!, id, reason);
  sendResponse(res, { message: 'Request cancelled', data: request });
};
