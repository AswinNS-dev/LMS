import { Router } from 'express';
import { courseController } from '../controllers/courseController.js';
import {
  authenticate,
  optionalAuth,
  authorizeRoles,
  requireTenant,
} from '../middleware/authMiddleware.js';

const router = Router();

// Public/optional-auth list & detail (uses tenant scope when authenticated, demo fallback when unauthenticated)
router.get('/', optionalAuth, courseController.list);
router.get('/:id', optionalAuth, courseController.getById);

// Protected multi-tenant course management routes
router.post(
  '/',
  authenticate,
  requireTenant,
  authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN', 'INSTRUCTOR'),
  courseController.create
);

router.patch(
  '/:id/status',
  authenticate,
  requireTenant,
  authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN', 'INSTRUCTOR'),
  courseController.updateStatus
);

router.delete(
  '/:id',
  authenticate,
  requireTenant,
  authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN'),
  courseController.remove
);

export default router;
