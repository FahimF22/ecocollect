import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.js';
import { adminAreaRoutes } from '../modules/area/area.routes.js';
import { adminCategoryRoutes } from '../modules/category/category.routes.js';
import { adminOperatorRoutes } from '../modules/operator/operator.routes.js';
import { adminPaymentRoutes } from '../modules/payment/payment.routes.js';
import { adminRequestRoutes } from '../modules/request/request.routes.js';
import { adminCenterRoutes } from '../modules/recyclingCenter/recyclingCenter.routes.js';
import * as statsController from '../modules/stats/stats.controller.js';

/**
 * Everything under /api/admin requires a valid token from an active admin.
 * The check runs once here, before any admin route.
 */
const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', statsController.admin);
router.use('/categories', adminCategoryRoutes);
router.use('/areas', adminAreaRoutes);
router.use('/recycling-centers', adminCenterRoutes);
router.use('/operators', adminOperatorRoutes);
router.use('/requests', adminRequestRoutes);
router.use('/payments', adminPaymentRoutes);

export default router;
