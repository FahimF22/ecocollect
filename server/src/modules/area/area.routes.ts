import { Router } from 'express';
import * as areaController from './area.controller.js';

const router = Router();

// Public: active areas only (customers pick their pickup area from this list).
router.get('/', areaController.listActive);

export default router;

/** Mounted under /api/admin/areas (admin only). */
export const adminAreaRoutes = Router();

adminAreaRoutes.get('/', areaController.list);
adminAreaRoutes.get('/cities', areaController.cities);
adminAreaRoutes.post('/', areaController.create);
adminAreaRoutes.get('/:id', areaController.getOne);
adminAreaRoutes.patch('/:id', areaController.update);
adminAreaRoutes.patch('/:id/status', areaController.setStatus);
adminAreaRoutes.delete('/:id', areaController.remove);
