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
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createDeliverySchema,
  updateDeliverySchema,
  deliveryParamsSchema,
  assignDeliverySchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, requireRole('admin', 'dispatcher'));

router.get('/', getDeliveries);

router.post(
  '/',
  validate(createDeliverySchema),
  createDelivery
);

router.get(
  '/:id',
  validate({ params: deliveryParamsSchema }),
  getDeliveryById
);

router.patch(
  '/:id',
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
  validate({ params: deliveryParamsSchema, body: assignDeliverySchema }),
  assignDelivery
);

router.post(
  '/:id/unassign',
  validate({ params: deliveryParamsSchema }),
  unassignDelivery
);

export default router;
