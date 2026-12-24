import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams } from '../../utils/validation.js';
import * as adminService from './request.admin.service.js';
import {
  adminNotesSchema,
  assignOperatorSchema,
  listRequestsQuery,
  rejectRequestSchema,
} from './request.validation.js';

export const list: RequestHandler = async (req, res) => {
  const query = listRequestsQuery.parse(req.query);
  const { requests, meta } = await adminService.listAllRequests(query);
  sendResponse(res, { message: 'Requests fetched', data: requests, meta });
};

export const statusCounts: RequestHandler = async (_req, res) => {
  const counts = await adminService.allStatusCounts();
  sendResponse(res, { message: 'Status counts fetched', data: counts });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const request = await adminService.getRequestForAdmin(id);
  sendResponse(res, { message: 'Request fetched', data: request });
};

export const approve: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { operatorId, note } = assignOperatorSchema.parse(req.body);
  const request = await adminService.approveRequest(id, operatorId, req.user!, note);
  sendResponse(res, { message: 'Request approved and operator assigned', data: request });
};

export const reject: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { reason } = rejectRequestSchema.parse(req.body);
  const request = await adminService.rejectRequest(id, reason, req.user!);
  sendResponse(res, { message: 'Request rejected', data: request });
};

export const reassign: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { operatorId, note } = assignOperatorSchema.parse(req.body);
  const request = await adminService.reassignRequest(id, operatorId, req.user!, note);
  sendResponse(res, { message: 'Operator reassigned', data: request });
};

export const updateNotes: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { adminNotes } = adminNotesSchema.parse(req.body);
  const request = await adminService.updateAdminNotes(id, adminNotes);
  sendResponse(res, { message: 'Notes saved', data: request });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  await adminService.deleteRequest(id);
  sendResponse(res, { message: 'Request deleted' });
};
