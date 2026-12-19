import { Router } from 'express';
import { getDbState } from '../config/db.js';
import authRoutes from './authRoutes.js';
import incidentRoutes from './incidentRoutes.js';
import monitorRoutes from './monitorRoutes.js';
import simulatorRoutes from './simulatorRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      dbState: getDbState(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/monitors', monitorRoutes);
router.use('/incidents', incidentRoutes);
router.use('/simulator', simulatorRoutes);

export default router;
