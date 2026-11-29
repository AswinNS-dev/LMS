import { Router } from 'express';
import { enrollmentController } from '../controllers/enrollmentController.js';
import { authenticate, requireTenant } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/me', authenticate, requireTenant, enrollmentController.listMine);
router.post('/', authenticate, requireTenant, enrollmentController.enroll);

export default router;
