import { Router } from 'express';
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  resolveIncident,
} from '../controllers/incident.controller';
import { validate } from '../middleware';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createIncidentSchema,
  updateIncidentSchema,
  resolveIncidentSchema,
  incidentParamsSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, requireRole('admin', 'dispatcher'));

router.get('/', getIncidents);

router.post('/', validate(createIncidentSchema), createIncident);

router.get(
  '/:id',
  validate({ params: incidentParamsSchema }),
  getIncidentById
);

router.patch(
  '/:id',
  validate({ params: incidentParamsSchema, body: updateIncidentSchema }),
  updateIncident
);

router.patch(
  '/:id/resolve',
  validate({ params: incidentParamsSchema, body: resolveIncidentSchema }),
  resolveIncident
);

export default router;
