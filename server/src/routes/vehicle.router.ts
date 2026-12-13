import { Router } from 'express';
import {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deactivateVehicle,
} from '../controllers/vehicle.controller';
import { validate } from '../middleware';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createVehicleSchema,
  updateVehicleSchema,
  vehicleParamsSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, denyViewerMutations);

router.get('/', requireRole('admin', 'dispatcher', 'demo', 'viewer'), getVehicles);

router.post(
  '/',
  requireRole('admin', 'demo'),
  validate(createVehicleSchema),
  createVehicle
);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher', 'demo', 'viewer'),
  validate({ params: vehicleParamsSchema }),
  getVehicleById
);

router.patch(
  '/:id',
  requireRole('admin', 'demo'),
  validate({ params: vehicleParamsSchema, body: updateVehicleSchema }),
  updateVehicle
);

router.patch(
  '/:id/deactivate',
  requireRole('admin', 'demo'),
  validate({ params: vehicleParamsSchema }),
  deactivateVehicle
);

export default router;
