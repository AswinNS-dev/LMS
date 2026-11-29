import { Router } from 'express';
import { organizationController } from '../controllers/organizationController.js';
import { authenticate, authorizeRoles, requireTenant } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/current', authenticate, requireTenant, organizationController.getCurrent);
router.get(
  '/members',
  authenticate,
  requireTenant,
  authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN'),
  organizationController.listMembers
);

export default router;
