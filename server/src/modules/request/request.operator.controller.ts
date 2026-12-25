import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams } from '../../utils/validation.js';
import * as operatorService from './request.operator.service.js';
import {
  collectRequestSchema,
  itemParams,
  listRequestsQuery,
  processItemSchema,
  scheduleRequestSchema,
} from './request.validation.js';

export const list: RequestHandler = async (req, res) => {
  const query = listRequestsQuery.parse(req.query);
  const { requests, meta } = await operatorService.listAssignedRequests(req.user!._id, query);
  sendResponse(res, { message: 'Assigned requests fetched', data: requests, meta });
};

export const statusCounts: RequestHandler = async (req, res) => {
  const counts = await operatorService.assignedStatusCounts(req.user!._id);
  sendResponse(res, { message: 'Status counts fetched', data: counts });
};

export const summary: RequestHandler = async (req, res) => {
  const data = await operatorService.operatorSummary(req.user!._id);
  sendResponse(res, { message: 'Dashboard summary fetched', data });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const request = await operatorService.getAssignedRequest(req.user!._id, id);
  sendResponse(res, { message: 'Request fetched', data: request });
};

export const schedule: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = scheduleRequestSchema.parse(req.body);
  const request = await operatorService.scheduleRequest(req.user!, id, input);
  sendResponse(res, { message: 'Pickup scheduled', data: request });
};

export const collect: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = collectRequestSchema.parse(req.body);
  const request = await operatorService.collectRequest(req.user!, id, input);
  sendResponse(res, { message: 'Collection recorded and final fee calculated', data: request });
};

export const processItem: RequestHandler = async (req, res) => {
  const { id, itemId } = itemParams.parse(req.params);
  const input = processItemSchema.parse(req.body);
  const request = await operatorService.processItem(req.user!, id, itemId, input);
  const allProcessed = request.items.every((item) => item.processingStatus === 'PROCESSED');
  sendResponse(res, {
    message: allProcessed
      ? 'Recycling recorded. Every category is processed: you can now complete the request.'
      : 'Recycling recorded',
    data: request,
  });
};

export const complete: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const request = await operatorService.completeRequest(req.user!, id);
  sendResponse(res, { message: 'Request completed', data: request });
};
