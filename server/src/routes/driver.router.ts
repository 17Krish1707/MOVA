import { Router } from 'express';
import {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deactivateDriver,
} from '../controllers/driver.controller';
import { validate } from '../middleware';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import {
  createDriverSchema,
  updateDriverSchema,
  driverParamsSchema,
} from '../schemas';

const router = Router();

router.use(requireAuth, requireCsrf, denyViewerMutations);

router.get('/', requireRole('admin', 'dispatcher', 'demo', 'viewer'), getDrivers);

router.post(
  '/',
  requireRole('admin', 'demo'),
  validate(createDriverSchema),
  createDriver
);

router.get(
  '/:id',
  requireRole('admin', 'dispatcher', 'demo', 'viewer'),
  validate({ params: driverParamsSchema }),
  getDriverById
);

router.patch(
  '/:id',
  requireRole('admin', 'demo'),
  validate({ params: driverParamsSchema, body: updateDriverSchema }),
  updateDriver
);

router.patch(
  '/:id/deactivate',
  requireRole('admin', 'demo'),
  validate({ params: driverParamsSchema }),
  deactivateDriver
);

export default router;
