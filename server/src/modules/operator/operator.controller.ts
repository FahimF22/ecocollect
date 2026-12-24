import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import { idParams, statusBody } from '../../utils/validation.js';
import * as operatorService from './operator.service.js';
import {
  createOperatorSchema,
  listOperatorsQuery,
  resetPasswordSchema,
  updateOperatorSchema,
} from './operator.validation.js';

export const list: RequestHandler = async (req, res) => {
  const query = listOperatorsQuery.parse(req.query);
  const { operators, meta } = await operatorService.listOperators(query);
  sendResponse(res, { message: 'Operators fetched', data: operators, meta });
};

export const assignable: RequestHandler = async (_req, res) => {
  const operators = await operatorService.listAssignableOperators();
  sendResponse(res, { message: 'Active operators fetched', data: operators });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const operator = await operatorService.getOperator(id);
  sendResponse(res, { message: 'Operator fetched', data: operator });
};

export const create: RequestHandler = async (req, res) => {
  const input = createOperatorSchema.parse(req.body);
  const operator = await operatorService.createOperator(input, req.user!.name);
  sendResponse(res, { statusCode: 201, message: 'Operator account created', data: operator });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = updateOperatorSchema.parse(req.body);
  const operator = await operatorService.updateOperator(id, input);
  sendResponse(res, { message: 'Operator updated', data: operator });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isActive } = statusBody.parse(req.body);
  const operator = await operatorService.setOperatorStatus(id, isActive);
  sendResponse(res, {
    message: isActive ? 'Operator activated' : 'Operator deactivated and signed out',
    data: operator,
  });
};

export const resetPassword: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { password } = resetPasswordSchema.parse(req.body);
  await operatorService.resetOperatorPassword(id, password);
  sendResponse(res, { message: 'Temporary password updated' });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  await operatorService.deleteOperator(id);
  sendResponse(res, { message: 'Operator deleted' });
};
