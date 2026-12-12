import { Router } from 'express';
import {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deactivateVehicle,
} from '../controllers/vehicle.controller';
import { validate } from '../middleware';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createVehicleSchema,
  updateVehicleSchema,
  vehicleParamsSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf);

router.get('/', requireRole('admin', 'dispatcher'), getVehicles);

router.post(
  '/',
  requireRole('admin'),
  validate(createVehicleSchema),
  createVehicle
);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher'),
  validate({ params: vehicleParamsSchema }),
  getVehicleById
);

router.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: vehicleParamsSchema, body: updateVehicleSchema }),
  updateVehicle
);

router.patch(
  '/:id/deactivate',
  requireRole('admin'),
  validate({ params: vehicleParamsSchema }),
  deactivateVehicle
);

export default router;
