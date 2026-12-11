import { Router } from 'express';
import { getOperationalAnalytics } from '../controllers/analytics.controller';
import { validate } from '../middleware';
import { analyticsQuerySchema } from '../schemas';

const router = Router();

router.get('/', validate({ query: analyticsQuerySchema }), getOperationalAnalytics);

export default router;
