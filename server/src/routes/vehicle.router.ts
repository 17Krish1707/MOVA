import { Router } from 'express';
import {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deactivateVehicle,
} from '../controllers/vehicle.controller';
import { validate } from '../middleware';
import {
  createVehicleSchema,
  updateVehicleSchema,
  vehicleParamsSchema,
} from '../schemas';

const router = Router();

router.get('/', getVehicles);

router.post(
  '/',
  validate(createVehicleSchema),
  createVehicle
);

router.get(
  '/:id',
  validate({ params: vehicleParamsSchema }),
  getVehicleById
);

router.patch(
  '/:id',
  validate({ params: vehicleParamsSchema, body: updateVehicleSchema }),
  updateVehicle
);

router.patch(
  '/:id/deactivate',
  validate({ params: vehicleParamsSchema }),
  deactivateVehicle
);

export default router;
