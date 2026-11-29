import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import courseRoutes from './courseRoutes.js';
import organizationRoutes from './organizationRoutes.js';
import enrollmentRoutes from './enrollmentRoutes.js';
import learnerRoutes from './learnerRoutes.js';
import instructorRoutes from '../modules/instructor/routes/instructorRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/organizations', organizationRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/learner', learnerRoutes);
router.use('/instructor', instructorRoutes);

export default router;
