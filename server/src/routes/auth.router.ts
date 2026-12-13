import { Router } from 'express';
import { demoLogin, getCsrfToken, getMe, login, logout } from '../controllers/auth.controller';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema } from '../schemas/auth.schema';

const router = Router();

router.get('/csrf', getCsrfToken);
router.post('/login', requireCsrf, validate(loginSchema), login);
router.post('/demo', requireCsrf, demoLogin);
router.post('/logout', requireAuth, requireCsrf, logout);
router.get('/me', requireAuth, getMe);

export default router;
