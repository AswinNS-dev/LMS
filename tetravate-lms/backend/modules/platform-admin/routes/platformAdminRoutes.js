import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../../middleware/authMiddleware.js';
import { testConnection } from '../../../config/db.js';
import { config } from '../../../config/env.js';
import { verifyToken } from '../../../utils/auth.js';
import { sendResponse } from '../../../utils/response.js';
import { platformAdminController } from '../controllers/platformAdminController.js';

const router = Router();

/**
 * Role-based access control guard for Platform Admin routes.
 * Enforces full JWT authentication + PLATFORM_ADMIN role when PostgreSQL is active.
 * In unconfigured local development mode, enforces role if a token is supplied and
 * otherwise binds the development Platform Admin context.
 */
async function requirePlatformAdmin(req, res, next) {
  const dbStatus = await testConnection();
  if (dbStatus.connected) {
    return authenticate(req, res, () => authorizeRoles('PLATFORM_ADMIN')(req, res, next));
  }

  if (config.env === 'production') {
    return sendResponse({
      res,
      statusCode: 503,
      message: 'Database is not configured in production mode',
      error: { code: 'DATABASE_UNAVAILABLE' },
    });
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7));
    if (payload && payload.role !== 'PLATFORM_ADMIN') {
      return sendResponse({
        res,
        statusCode: 403,
        message: 'You do not have permission to access Platform Administration',
        error: { code: 'FORBIDDEN' },
      });
    }
    if (payload) {
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        organizationId: payload.organizationId,
      };
      return next();
    }
  }

  req.user = {
    id: 'usr-pa-001',
    email: 'admin@tetravate.com',
    firstName: 'Aarav',
    lastName: 'Mehta',
    role: 'PLATFORM_ADMIN',
    organizationId: '11111111-1111-1111-1111-111111111111',
  };
  return next();
}

router.use(requirePlatformAdmin);

// Dashboard
router.get('/dashboard', platformAdminController.getDashboard);

// Organizations
router.get('/organizations', platformAdminController.listOrganizations);
router.post('/organizations', platformAdminController.createOrganization);
router.get('/organizations/:id', platformAdminController.getOrganizationDetail);
router.patch('/organizations/:id', platformAdminController.updateOrganization);
router.patch('/organizations/:id/status', platformAdminController.updateOrganizationStatus);
router.delete('/organizations/:id', platformAdminController.deleteOrganization);

// Users
router.get('/users', platformAdminController.listUsers);
router.post('/users', platformAdminController.createUser);
router.post('/users/bulk-status', platformAdminController.bulkUpdateUserStatus);
router.get('/users/:id', platformAdminController.getUserDetail);
router.patch('/users/:id', platformAdminController.updateUser);
router.patch('/users/:id/status', platformAdminController.updateUserStatus);
router.post('/users/:id/reset-password', platformAdminController.resetUserPassword);

// Courses
router.get('/courses', platformAdminController.listCourses);
router.get('/courses/:id', platformAdminController.getCourseDetail);
router.patch('/courses/:id/flag', platformAdminController.flagCourse);
router.patch('/courses/:id/status', platformAdminController.updateCourseStatus);

// Subscriptions & Plans
router.get('/plans', platformAdminController.listPlans);
router.post('/plans', platformAdminController.createPlan);
router.patch('/plans/:id', platformAdminController.updatePlan);
router.get('/subscriptions', platformAdminController.listSubscriptions);
router.post('/subscriptions', platformAdminController.assignSubscription);
router.patch('/subscriptions/:id', platformAdminController.updateSubscription);

// Analytics
router.get('/analytics', platformAdminController.getAnalytics);

// Audit Logs
router.get('/audit-logs', platformAdminController.listAuditLogs);

// Notifications
router.get('/notifications', platformAdminController.listNotifications);
router.patch('/notifications/read-all', platformAdminController.markAllNotificationsRead);
router.patch('/notifications/:id/read', platformAdminController.markNotificationRead);
router.delete('/notifications/:id', platformAdminController.archiveNotification);

// Settings
router.get('/settings', platformAdminController.getSettings);
router.put('/settings/:category', platformAdminController.updateSettings);

// Announcements
router.get('/announcements', platformAdminController.listAnnouncements);
router.post('/announcements', platformAdminController.createAnnouncement);
router.patch('/announcements/:id', platformAdminController.updateAnnouncement);
router.delete('/announcements/:id', platformAdminController.deleteAnnouncement);

// Roles & Security
router.get('/roles', platformAdminController.getRoles);
router.put('/roles/:role/permissions', platformAdminController.updateRolePermissions);
router.get('/security', platformAdminController.getSecurityOverview);

export default router;
