import { Router } from 'express';
import {
  getRoutes,
  getRouteById,
  createRoute,
  reorderRouteStops,
  startRoute,
  completeRouteStop,
  skipRouteStop,
  cancelRoute,
} from '../controllers/route.controller';
import { validate } from '../middleware';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createRouteSchema,
  reorderRouteStopsSchema,
  routeParamsSchema,
  completeRouteStopParamsSchema,
  skipRouteStopSchema,
  cancelRouteSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, denyViewerMutations);

router.get('/', requireRole('admin', 'dispatcher', 'demo', 'viewer'), getRoutes);

router.post('/', requireRole('admin', 'dispatcher', 'demo'), validate(createRouteSchema), createRoute);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher', 'demo', 'viewer'),
  validate({ params: routeParamsSchema }),
  getRouteById
);

router.patch(
  '/:id/stops/reorder',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: routeParamsSchema, body: reorderRouteStopsSchema }),
  reorderRouteStops
);

router.patch(
  '/:id/start',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: routeParamsSchema }),
  startRoute
);

router.patch(
  '/:id/stops/:deliveryId/complete',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: completeRouteStopParamsSchema }),
  completeRouteStop
);

router.patch(
  '/:id/stops/:deliveryId/skip',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: completeRouteStopParamsSchema, body: skipRouteStopSchema }),
  skipRouteStop
);

router.patch(
  '/:id/cancel',
  requireRole('admin', 'dispatcher', 'demo'),
  validate({ params: routeParamsSchema, body: cancelRouteSchema }),
  cancelRoute
);

export default router;
