import { Router } from 'express';
import { getOperationalAnalytics } from '../controllers/analytics.controller';
import { validate } from '../middleware';
import { requireAuth, requireRole } from '../middleware/auth';
import { analyticsQuerySchema } from '../schemas';

const router = Router();

router.use(requireAuth, requireRole('admin', 'dispatcher', 'demo', 'viewer'));

router.get('/', validate({ query: analyticsQuerySchema }), getOperationalAnalytics);

export default router;
