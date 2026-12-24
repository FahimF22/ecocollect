import { Router } from 'express';
import * as categoryController from './category.controller.js';

const router = Router();

// Public: only active categories are ever returned here.
router.get('/', categoryController.listActive);
router.get('/:idOrSlug', categoryController.getActive);

export default router;
