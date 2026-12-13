import { Router } from 'express';
import {
  getDeliveries,
  createDelivery,
  getDeliveryById,
  updateDelivery,
  deleteDelivery,
  assignDelivery,
  unassignDelivery,
} from '../controllers/delivery.controller';
import { validate } from '../middleware';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createDeliverySchema,
  updateDeliverySchema,
  deliveryParamsSchema,
  assignDeliverySchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, denyViewerMutations);

router.get('/', requireRole('admin', 'dispatcher', 'viewer'), getDeliveries);

router.post(
  '/',
  requireRole('admin', 'dispatcher'),
  validate(createDeliverySchema),
  createDelivery
);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher', 'viewer'),
  validate({ params: deliveryParamsSchema }),
  getDeliveryById
);

router.patch(
  '/:id',
  requireRole('admin', 'dispatcher'),
  validate({ params: deliveryParamsSchema, body: updateDeliverySchema }),
  updateDelivery
);

router.delete(
  '/:id',
  requireRole('admin'),
  validate({ params: deliveryParamsSchema }),
  deleteDelivery
);

router.post(
  '/:id/assign',
  requireRole('admin', 'dispatcher'),
  validate({ params: deliveryParamsSchema, body: assignDeliverySchema }),
  assignDelivery
);

router.post(
  '/:id/unassign',
  requireRole('admin', 'dispatcher'),
  validate({ params: deliveryParamsSchema }),
  unassignDelivery
);

export default router;
