import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import * as paymentController from './payment.controller.js';

/** Mounted under /api/payments: customers pay for and see only their own requests. */
const router = Router();

router.use(authenticate, authorize('customer'));

router.post('/checkout', paymentController.checkout);
router.get('/verify', paymentController.verify);
router.get('/', paymentController.listMine);
router.get('/summary', paymentController.mySummary);
router.get('/:id', paymentController.getMine);
router.patch('/:id/cancel', paymentController.cancel);

export default router;

/** Mounted under /api/admin/payments (admin only). */
export const adminPaymentRoutes = Router();

adminPaymentRoutes.get('/', paymentController.list);
adminPaymentRoutes.get('/summary', paymentController.summary);
adminPaymentRoutes.get('/:id', paymentController.getOne);
