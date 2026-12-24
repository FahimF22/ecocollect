import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import * as customerController from './request.customer.controller.js';

/** Mounted under /api/requests: customers manage only their own requests. */
const router = Router();

router.use(authenticate, authorize('customer'));

router.post('/', customerController.create);
router.get('/', customerController.listMine);
router.get('/status-counts', customerController.statusCounts);
router.get('/:id', customerController.getMine);
router.patch('/:id/cancel', customerController.cancel);

export default router;
