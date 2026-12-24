import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import * as centerController from './recyclingCenter.controller.js';

const router = Router();

// Operators choose from active centers when recording recycling.
router.get('/', authenticate, authorize('operator', 'admin'), centerController.listActive);

export default router;

/** Mounted under /api/admin/recycling-centers (admin only). */
export const adminCenterRoutes = Router();

adminCenterRoutes.get('/', centerController.list);
adminCenterRoutes.post('/', centerController.create);
adminCenterRoutes.get('/:id', centerController.getOne);
adminCenterRoutes.patch('/:id', centerController.update);
adminCenterRoutes.patch('/:id/status', centerController.setStatus);
adminCenterRoutes.delete('/:id', centerController.remove);
