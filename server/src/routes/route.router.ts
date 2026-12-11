import { Router } from 'express';
import {
  getRoutes,
  getRouteById,
  createRoute,
  reorderRouteStops,
  startRoute,
  completeRouteStop,
} from '../controllers/route.controller';
import { validate } from '../middleware';
import {
  createRouteSchema,
  reorderRouteStopsSchema,
  routeParamsSchema,
  completeRouteStopParamsSchema,
} from '../schemas';

const router = Router();

router.get('/', getRoutes);

router.post('/', validate(createRouteSchema), createRoute);

router.get('/:id', validate({ params: routeParamsSchema }), getRouteById);

router.patch(
  '/:id/stops/reorder',
  validate({ params: routeParamsSchema, body: reorderRouteStopsSchema }),
  reorderRouteStops
);

router.patch('/:id/start', validate({ params: routeParamsSchema }), startRoute);

router.patch(
  '/:id/stops/:deliveryId/complete',
  validate({ params: completeRouteStopParamsSchema }),
  completeRouteStop
);

export default router;
