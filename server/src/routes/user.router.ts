import { Router } from 'express';
import { createUser, getUsers, updateUser } from '../controllers/user.controller';
import { denyViewerMutations, requireAuth, requireCsrf, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createUserSchema, updateUserSchema, userParamsSchema } from '../schemas/auth.schema';

const router = Router();

router.use(requireAuth, requireRole('admin'), requireCsrf, denyViewerMutations);

router.get('/', getUsers);
router.post('/', validate(createUserSchema), createUser);
router.patch('/:id', validate({ params: userParamsSchema, body: updateUserSchema }), updateUser);

export default router;
