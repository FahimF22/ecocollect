import { Router } from 'express';
import { optionalAuthenticate } from '../../middlewares/auth.js';
import { rateLimit } from '../../middlewares/rateLimit.js';
import * as aiController from './ai.controller.js';

const router = Router();

// Open to visitors and signed-in users alike; a signed-in user is greeted by name.
router.post(
  '/chat',
  optionalAuthenticate,
  rateLimit({
    windowMs: 60_000,
    max: 10,
    message: "You're sending messages quickly. Please wait a moment and try again.",
  }),
  aiController.chat,
);

export default router;
