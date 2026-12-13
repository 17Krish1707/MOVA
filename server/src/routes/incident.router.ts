import { Router } from 'express';
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  resolveIncident,
} from '../controllers/incident.controller';
import { validate } from '../middleware';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createIncidentSchema,
  updateIncidentSchema,
  resolveIncidentSchema,
  incidentParamsSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, denyViewerMutations);

router.get('/', requireRole('admin', 'dispatcher', 'demo', 'viewer'), getIncidents);

router.post('/', requireRole('admin', 'dispatcher', 'demo'), validate(createIncidentSchema), createIncident);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher', 'demo', 'viewer'),
  validate({ params: incidentParamsSchema }),
  getIncidentById
);

router.patch(
  '/:id',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: incidentParamsSchema, body: updateIncidentSchema }),
  updateIncident
);

router.patch(
  '/:id/resolve',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: incidentParamsSchema, body: resolveIncidentSchema }),
  resolveIncident
);

export default router;
