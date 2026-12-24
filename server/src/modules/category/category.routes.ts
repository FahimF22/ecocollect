import { Router } from 'express';
import { imageUpload } from '../../middlewares/upload.js';
import * as categoryController from './category.controller.js';

const router = Router();

// Public: only active categories are ever returned here.
router.get('/', categoryController.listActive);
router.get('/:idOrSlug', categoryController.getActive);

export default router;

/** Mounted under /api/admin/categories (admin only). */
export const adminCategoryRoutes = Router();

adminCategoryRoutes.get('/', categoryController.list);
adminCategoryRoutes.post('/', imageUpload('image'), categoryController.create);
adminCategoryRoutes.get('/pricing', categoryController.pricing);
adminCategoryRoutes.get('/:id', categoryController.getOne);
adminCategoryRoutes.patch('/:id', imageUpload('image'), categoryController.update);
adminCategoryRoutes.patch('/:id/status', categoryController.setStatus);
adminCategoryRoutes.patch('/:id/price', categoryController.updatePrice);
adminCategoryRoutes.delete('/:id', categoryController.remove);
