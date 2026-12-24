import { Router } from 'express';
import * as areaController from './area.controller.js';

const router = Router();

// Public: active areas only (customers pick their pickup area from this list).
router.get('/', areaController.listActive);

export default router;
