import { Router } from 'express';
import { organizationController } from '../controllers/organizationController.js';
import { authenticate, authorizeRoles, requireTenant } from '../middleware/authMiddleware.js';

const router = Router();
const orgAdminOnly = [authenticate, requireTenant, authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN')];

// Current organization & settings
router.get('/current', authenticate, requireTenant, organizationController.getCurrent);
router.patch('/settings', ...orgAdminOnly, organizationController.updateSettings);

// Dashboard
router.get('/dashboard', ...orgAdminOnly, organizationController.getDashboard);

// Members / Users / Instructors / Learners
router.get('/members', ...orgAdminOnly, organizationController.listMembers);
router.post('/members', ...orgAdminOnly, organizationController.createMember);
router.patch('/members/:id', ...orgAdminOnly, organizationController.updateMember);
router.delete('/members/:id', ...orgAdminOnly, organizationController.deleteMember);

// Courses
router.get('/courses', ...orgAdminOnly, organizationController.listCourses);
router.post('/courses', ...orgAdminOnly, organizationController.createCourse);
router.patch('/courses/:id', ...orgAdminOnly, organizationController.updateCourse);
router.delete('/courses/:id', ...orgAdminOnly, organizationController.deleteCourse);

// Batches
router.get('/batches', ...orgAdminOnly, organizationController.listBatches);
router.get('/batches/:id', ...orgAdminOnly, organizationController.getBatch);
router.post('/batches', ...orgAdminOnly, organizationController.createBatch);
router.patch('/batches/:id', ...orgAdminOnly, organizationController.updateBatch);
router.delete('/batches/:id', ...orgAdminOnly, organizationController.deleteBatch);
router.post('/batches/:id/members', ...orgAdminOnly, organizationController.addBatchMember);
router.delete('/batches/:id/members/:userId', ...orgAdminOnly, organizationController.removeBatchMember);

// Enrollments
router.get('/enrollments', ...orgAdminOnly, organizationController.listEnrollments);
router.post('/enrollments', ...orgAdminOnly, organizationController.createEnrollment);
router.patch('/enrollments/:id/status', ...orgAdminOnly, organizationController.updateEnrollmentStatus);

// Announcements
router.get('/announcements', ...orgAdminOnly, organizationController.listAnnouncements);
router.post('/announcements', ...orgAdminOnly, organizationController.createAnnouncement);
router.patch('/announcements/:id', ...orgAdminOnly, organizationController.updateAnnouncement);
router.delete('/announcements/:id', ...orgAdminOnly, organizationController.deleteAnnouncement);

// Academic Calendar
router.get('/calendar', ...orgAdminOnly, organizationController.listCalendarEvents);
router.post('/calendar', ...orgAdminOnly, organizationController.createCalendarEvent);
router.delete('/calendar/:id', ...orgAdminOnly, organizationController.deleteCalendarEvent);

// Certificates & Templates
router.get('/certificates', ...orgAdminOnly, organizationController.listCertificates);
router.post('/certificates/issue', ...orgAdminOnly, organizationController.issueCertificate);
router.patch('/certificates/:id/revoke', ...orgAdminOnly, organizationController.revokeCertificate);
router.post('/certificates/templates', ...orgAdminOnly, organizationController.createTemplate);
router.delete('/certificates/templates/:id', ...orgAdminOnly, organizationController.deleteTemplate);

export default router;
