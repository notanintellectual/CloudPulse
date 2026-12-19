import { Router } from 'express';
import {
  getSimulatorMode,
  handleSimulatorTarget,
  setSimulatorMode,
} from '../controllers/simulatorController.js';
import authMiddleware from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { simulatorModeSchema } from '../validators/incidentValidators.js';

const router = Router();

// Public so the background ping worker and on-demand probes can call it without auth headers
router.get('/target', handleSimulatorTarget);

// Authenticated dashboard controls
router.get('/mode', authMiddleware, getSimulatorMode);
router.post('/mode', authMiddleware, validate(simulatorModeSchema), setSimulatorMode);

export default router;
