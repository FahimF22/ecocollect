import { Router } from 'express';
import * as statsController from './stats.controller.js';

const router = Router();

// Public impact numbers shown on the home page.
router.get('/overview', statsController.publicOverview);

export default router;
