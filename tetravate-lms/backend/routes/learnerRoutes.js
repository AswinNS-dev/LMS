import { Router } from 'express';
import { learnerController } from '../controllers/learnerController.js';
import learnerExperienceRoutes from './learnerExperienceRoutes.js';
import { authenticate, authorizeRoles, requireTenant } from '../middleware/authMiddleware.js';

const router = Router();

// Learner-only API. Tenant context and identity are always taken from the
// verified JWT (req.user); the frontend never supplies user or organization ids.
router.use(authenticate, requireTenant, authorizeRoles('LEARNER'));

router.get('/dashboard', learnerController.dashboard);

router.get('/courses', learnerController.listCourses);
router.get('/catalog', learnerController.listCatalog);
router.get('/courses/:courseId', learnerController.getCourse);

router.get('/lessons/:lessonId', learnerController.getLesson);
router.post('/lessons/:lessonId/complete', learnerController.completeLesson);
router.put('/lessons/:lessonId/position', learnerController.saveLessonPosition);

router.get('/quizzes', learnerController.listQuizzes);
router.get('/quizzes/:quizId', learnerController.getQuiz);
router.post('/quizzes/:quizId/attempts', learnerController.startQuizAttempt);
router.get('/quizzes/:quizId/attempts/:attemptId', learnerController.getQuizAttempt);
router.post('/quizzes/:quizId/attempts/:attemptId/submit', learnerController.submitQuizAttempt);

router.get('/assessments', learnerController.listAssessments);
router.get('/assessments/:assessmentId', learnerController.getAssessment);
router.post('/assessments/:assessmentId/attempts', learnerController.startAttempt);
router.get('/assessments/:assessmentId/attempts/:attemptId', learnerController.getAttemptResult);
router.post('/assessments/:assessmentId/attempts/:attemptId/submit', learnerController.submitAttempt);

router.get('/progress', learnerController.progress);
router.get('/recommendations', learnerController.recommendations);
router.get('/certificates', learnerController.certificates);

router.get('/notifications', learnerController.notifications);
router.post('/notifications/read-all', learnerController.markAllNotificationsRead);
router.patch('/notifications/:notificationId/read', learnerController.markNotificationRead);

router.get('/profile', learnerController.profile);
router.patch('/profile', learnerController.updateProfile);
router.get('/settings', learnerController.settings);
router.put('/settings', learnerController.updateSettings);

router.get('/ai/status', learnerController.aiStatus);
router.post('/ai/chat', learnerController.aiChat);
router.get('/ai/materials', learnerController.aiMaterials);

// Phase 2 learner experience features (study planner, notes, flashcards, practice,
// discussions, achievements, search, documents, accessibility, feedback).
router.use('/experience', learnerExperienceRoutes);

export default router;
