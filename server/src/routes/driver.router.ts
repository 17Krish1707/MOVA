import { Router } from 'express';
import {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deactivateDriver,
} from '../controllers/driver.controller';
import { validate } from '../middleware';
import {
  createDriverSchema,
  updateDriverSchema,
  driverParamsSchema,
} from '../schemas';

const router = Router();

router.get('/', getDrivers);

router.post(
  '/',
  validate(createDriverSchema),
  createDriver
);

router.get(
  '/:id',
  validate({ params: driverParamsSchema }),
  getDriverById
);

router.patch(
  '/:id',
  validate({ params: driverParamsSchema, body: updateDriverSchema }),
  updateDriver
);

router.patch(
  '/:id/deactivate',
  validate({ params: driverParamsSchema }),
  deactivateDriver
);

export default router;
