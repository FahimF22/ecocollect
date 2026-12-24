import { Router } from 'express';
import * as operatorController from './operator.controller.js';

/** Mounted under /api/admin/operators (admin only). Only admins create operators. */
export const adminOperatorRoutes = Router();

adminOperatorRoutes.get('/', operatorController.list);
adminOperatorRoutes.get('/assignable', operatorController.assignable);
adminOperatorRoutes.post('/', operatorController.create);
adminOperatorRoutes.get('/:id', operatorController.getOne);
adminOperatorRoutes.patch('/:id', operatorController.update);
adminOperatorRoutes.patch('/:id/status', operatorController.setStatus);
adminOperatorRoutes.patch('/:id/password', operatorController.resetPassword);
adminOperatorRoutes.delete('/:id', operatorController.remove);
