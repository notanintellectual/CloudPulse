import { Router } from 'express';
import { listIncidents, updateIncident } from '../controllers/incidentController.js';
import authMiddleware from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { listIncidentsQuerySchema, updateIncidentSchema } from '../validators/incidentValidators.js';

const router = Router();

router.use(authMiddleware);

router.get('/', validate(listIncidentsQuerySchema), listIncidents);
router.patch('/:id', validate(updateIncidentSchema), updateIncident);

export default router;
