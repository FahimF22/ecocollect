import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import * as adminController from './request.admin.controller.js';
import * as customerController from './request.customer.controller.js';

/** Mounted under /api/requests: customers manage only their own requests. */
const router = Router();

router.use(authenticate, authorize('customer'));

router.post('/', customerController.create);
router.get('/', customerController.listMine);
router.get('/status-counts', customerController.statusCounts);
router.get('/summary', customerController.summary);
router.get('/:id', customerController.getMine);
router.patch('/:id/cancel', customerController.cancel);

export default router;

/** Mounted under /api/admin/requests (admin only). */
export const adminRequestRoutes = Router();

adminRequestRoutes.get('/', adminController.list);
adminRequestRoutes.get('/status-counts', adminController.statusCounts);
adminRequestRoutes.get('/:id', adminController.getOne);
adminRequestRoutes.patch('/:id/approve', adminController.approve);
adminRequestRoutes.patch('/:id/reject', adminController.reject);
adminRequestRoutes.patch('/:id/reassign', adminController.reassign);
adminRequestRoutes.patch('/:id/notes', adminController.updateNotes);
adminRequestRoutes.delete('/:id', adminController.remove);
