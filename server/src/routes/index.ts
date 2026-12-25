import { Router } from 'express';
import { env } from '../config/env.js';
import { connectDB, getDbStatus } from '../config/db.js';
import { ensureDb } from '../middlewares/ensureDb.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from '../modules/ai/ai.routes.js';
import areaRoutes from '../modules/area/area.routes.js';
import categoryRoutes from '../modules/category/category.routes.js';
import notificationRoutes from '../modules/notification/notification.routes.js';
import paymentRoutes from '../modules/payment/payment.routes.js';
import recyclingCenterRoutes from '../modules/recyclingCenter/recyclingCenter.routes.js';
import requestRoutes, { operatorRequestRoutes } from '../modules/request/request.routes.js';
import statsRoutes from '../modules/stats/stats.routes.js';
import uploadRoutes from '../modules/upload/upload.routes.js';
import userRoutes from '../modules/user/user.routes.js';

const router = Router();

// Health check stays before `ensureDb` so it still answers when the database is down.
// It first tries to connect, because a fresh serverless instance has not connected yet.
router.get('/health', async (_req, res) => {
  await connectDB().catch(() => undefined); // a failure is reported below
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
router.use('/categories', categoryRoutes);
router.use('/areas', areaRoutes);
router.use('/stats', statsRoutes);
router.use('/recycling-centers', recyclingCenterRoutes);
router.use('/uploads', uploadRoutes);
router.use('/requests', requestRoutes);
router.use('/notifications', notificationRoutes);
router.use('/payments', paymentRoutes);
router.use('/operator/requests', operatorRequestRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);

export default router;
