import { Router } from 'express';
import {
  createMonitor,
  deleteMonitor,
  getMonitorById,
  listMonitors,
  triggerMonitorCheck,
  updateMonitor,
} from '../controllers/monitorController.js';
import authMiddleware from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  createMonitorSchema,
  listMonitorsQuerySchema,
  monitorDetailQuerySchema,
  updateMonitorSchema,
} from '../validators/monitorValidators.js';

const router = Router();

router.use(authMiddleware);

router.get('/', validate(listMonitorsQuerySchema), listMonitors);
router.post('/', validate(createMonitorSchema), createMonitor);
router.get('/:id', validate(monitorDetailQuerySchema), getMonitorById);
router.patch('/:id', validate(updateMonitorSchema), updateMonitor);
router.delete('/:id', deleteMonitor);
router.post('/:id/check', triggerMonitorCheck);

export default router;
