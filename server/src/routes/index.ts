import { Router } from 'express';
import { env } from '../config/env.js';
import { getDbStatus } from '../config/db.js';
import { ensureDb } from '../middlewares/ensureDb.js';
import userRoutes from '../modules/user/user.routes.js';

const router = Router();

// Health check stays before `ensureDb` so it still answers when the database is down.
router.get('/health', (_req, res) => {
  const database = getDbStatus();
  const healthy = database === 'connected';

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? 'OK' : 'Database unavailable',
    data: {
      environment: env.NODE_ENV,
      database,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// Every route below needs the database.
router.use(ensureDb);

router.use('/users', userRoutes);

export default router;
