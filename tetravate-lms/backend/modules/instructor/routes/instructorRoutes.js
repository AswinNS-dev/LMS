import { Router } from 'express';
import { instructorController } from '../controllers/instructorController.js';
import { instructorCourseController } from '../controllers/instructorCourseController.js';
import { courseContentController } from '../controllers/courseContentController.js';
import { learnerController } from '../controllers/learnerController.js';
import { assignmentController } from '../controllers/assignmentController.js';
import { assessmentController } from '../controllers/assessmentController.js';
import { teachingOpsController } from '../controllers/teachingOpsController.js';
import { messagingController } from '../controllers/messagingController.js';
import { notificationController } from '../controllers/notificationController.js';
import { analyticsController } from '../controllers/analyticsController.js';
import {
  authenticate,
  authorizeRoles,
  requireTenant,
} from '../../../middleware/authMiddleware.js';

const router = Router();

// ─── Public ──────────────────────────────────────────────────────────────────
router.get('/health', instructorController.health);

// ─── Protected (INSTRUCTOR only) ─────────────────────────────────────────────
const protect = [authenticate, requireTenant, authorizeRoles('INSTRUCTOR')];

router.get('/context',   ...protect, instructorController.getContext);
router.get('/dashboard', ...protect, instructorController.getDashboard);

// Courses (Phase 3 + Step 3 enhancements)
router.get('/courses',           ...protect, instructorCourseController.list);
router.get('/courses/:courseId', ...protect, instructorCourseController.getById);
router.put('/courses/:courseId', ...protect, instructorCourseController.update);
router.patch('/courses/:courseId/status', ...protect, instructorCourseController.updateStatus);

// Modules (Phase 3)
router.get('/courses/:courseId/modules',  ...protect, courseContentController.getCurriculum);
router.post('/courses/:courseId/modules', ...protect, courseContentController.createModule);
router.put('/modules/:moduleId',          ...protect, courseContentController.updateModule);
router.delete('/modules/:moduleId',       ...protect, courseContentController.deleteModule);
router.patch('/modules/:moduleId/reorder', ...protect, courseContentController.reorderModule);
router.patch('/modules/:moduleId/publish', ...protect, courseContentController.toggleModulePublish);

// Lessons (Phase 3)
router.post('/modules/:moduleId/lessons',  ...protect, courseContentController.createLesson);
router.put('/lessons/:lessonId',           ...protect, courseContentController.updateLesson);
router.delete('/lessons/:lessonId',        ...protect, courseContentController.deleteLesson);
router.patch('/lessons/:lessonId/reorder', ...protect, courseContentController.reorderLesson);
router.patch('/lessons/:lessonId/publish', ...protect, courseContentController.toggleLessonPublish);

// Learning Resources (Phase 3)
router.get('/lessons/:lessonId/resources',  ...protect, courseContentController.listResources);
router.post('/lessons/:lessonId/resources', ...protect, courseContentController.createResource);
router.put('/resources/:resourceId',        ...protect, courseContentController.updateResource);
router.delete('/resources/:resourceId',     ...protect, courseContentController.deleteResource);

// Learners (Phase 4 + Step 4 enhancements)
router.get('/learners/summary',             ...protect, learnerController.getSummary);
router.get('/learners',                     ...protect, learnerController.list);
router.get('/learners/:learnerId',          ...protect, learnerController.getProfile);
router.get('/learners/:learnerId/progress', ...protect, learnerController.getProgress);
router.get('/learners/:learnerId/assessments', ...protect, learnerController.getAssessments);
router.get('/learners/:learnerId/activity',    ...protect, learnerController.getActivity);
router.get('/learners/:learnerId/assignments', ...protect, assignmentController.listLearnerAssignments);

// Assignments, Submissions & Grading (Phase 5)
router.get('/assignments/summary', ...protect, assignmentController.getSummary);
router.get('/assignments',         ...protect, assignmentController.list);
router.post('/assignments',        ...protect, assignmentController.create);
router.get('/assignments/:assignmentId',    ...protect, assignmentController.getById);
router.put('/assignments/:assignmentId',    ...protect, assignmentController.update);
router.delete('/assignments/:assignmentId', ...protect, assignmentController.remove);
router.patch('/assignments/:assignmentId/publish', ...protect, assignmentController.togglePublish);

router.get('/assignments/:assignmentId/submissions', ...protect, assignmentController.listSubmissions);
router.get('/grading',                               ...protect, assignmentController.listGradingQueue);
router.get('/submissions/:submissionId',             ...protect, assignmentController.getSubmissionById);
router.get('/submissions/:submissionId/evaluations', ...protect, assignmentController.listEvaluations);
router.post('/submissions/:submissionId/evaluations', ...protect, assignmentController.evaluate);
router.patch('/submissions/:submissionId/publish-result',      ...protect, assignmentController.publishResult);
router.patch('/submissions/:submissionId/request-resubmission', ...protect, assignmentController.requestResubmission);

// Quizzes, Question Bank, Attempts & Evaluations (Phase 6)
router.get('/quizzes/summary', ...protect, assessmentController.getSummary);
router.get('/quizzes',         ...protect, assessmentController.listQuizzes);
router.post('/quizzes',        ...protect, assessmentController.createQuiz);
router.get('/quizzes/:quizId',    ...protect, assessmentController.getQuizById);
router.put('/quizzes/:quizId',    ...protect, assessmentController.updateQuiz);
router.delete('/quizzes/:quizId', ...protect, assessmentController.deleteQuiz);
router.patch('/quizzes/:quizId/publish', ...protect, assessmentController.togglePublishQuiz);

router.get('/quizzes/:quizId/questions',            ...protect, assessmentController.listQuestions);
router.post('/quizzes/:quizId/questions',           ...protect, assessmentController.addQuestion);
router.post('/quizzes/:quizId/questions/from-bank', ...protect, assessmentController.attachFromBank);
router.put('/questions/:questionId',                ...protect, assessmentController.updateQuestion);
router.delete('/questions/:questionId',             ...protect, assessmentController.deleteQuestion);
router.patch('/questions/:questionId/reorder',      ...protect, assessmentController.reorderQuestion);

router.get('/question-bank',             ...protect, assessmentController.listQuestionBank);
router.post('/question-bank',            ...protect, assessmentController.createBankQuestion);
router.put('/question-bank/:questionId', ...protect, assessmentController.updateBankQuestion);

router.get('/quizzes/:quizId/attempts', ...protect, assessmentController.listQuizAttempts);
router.get('/quizzes/:quizId/results',  ...protect, assessmentController.getQuizResults);
router.get('/assessments/grading',      ...protect, assessmentController.listGradingQueue);
router.get('/attempts/:attemptId',              ...protect, assessmentController.getAttemptById);
router.get('/attempts/:attemptId/evaluations',  ...protect, assessmentController.listAttemptEvaluations);
router.post('/attempts/:attemptId/evaluations', ...protect, assessmentController.evaluateAttempt);
router.patch('/attempts/:attemptId/publish-result', ...protect, assessmentController.publishAttemptResult);

// Teaching Operations: Schedule, Attendance & Announcements (Phase 7)
router.get('/classes/summary', ...protect, teachingOpsController.getClassSummary);
router.get('/classes',         ...protect, teachingOpsController.listClasses);
router.post('/classes',        ...protect, teachingOpsController.createClass);
router.get('/classes/:classId',          ...protect, teachingOpsController.getClassById);
router.put('/classes/:classId',          ...protect, teachingOpsController.updateClass);
router.patch('/classes/:classId/cancel',   ...protect, teachingOpsController.cancelClass);
router.patch('/classes/:classId/complete', ...protect, teachingOpsController.completeClass);

router.get('/attendance/summary', ...protect, teachingOpsController.getAttendanceSummary);
router.get('/attendance',         ...protect, teachingOpsController.getAttendanceHistory);
router.get('/attendance/export',  ...protect, teachingOpsController.exportAttendanceCsv);
router.get('/classes/:classId/attendance',  ...protect, teachingOpsController.getClassAttendance);
router.post('/classes/:classId/attendance', ...protect, teachingOpsController.saveClassAttendance);
router.put('/classes/:classId/attendance',  ...protect, teachingOpsController.saveClassAttendance);
router.get('/learners/:learnerId/attendance', ...protect, teachingOpsController.getLearnerAttendance);

router.get('/announcements',  ...protect, teachingOpsController.listAnnouncements);
router.post('/announcements', ...protect, teachingOpsController.createAnnouncement);
router.get('/announcements/:announcementId',          ...protect, teachingOpsController.getAnnouncementById);
router.put('/announcements/:announcementId',          ...protect, teachingOpsController.updateAnnouncement);
router.patch('/announcements/:announcementId/publish',   ...protect, teachingOpsController.publishAnnouncement);
router.patch('/announcements/:announcementId/unpublish', ...protect, teachingOpsController.unpublishAnnouncement);
router.patch('/announcements/:announcementId/archive',   ...protect, teachingOpsController.archiveAnnouncement);

// Messaging & Communication (Step 10)
router.get('/messages/recipients',   ...protect, messagingController.listRecipients);
router.get('/messages/unread-count', ...protect, messagingController.getUnreadCount);
router.get('/messages/conversations',  ...protect, messagingController.listConversations);
router.post('/messages/conversations', ...protect, messagingController.initiateConversation);
router.get('/messages/conversations/:conversationId',          ...protect, messagingController.getConversationById);
router.post('/messages/conversations/:conversationId/messages', ...protect, messagingController.sendMessage);
router.patch('/messages/conversations/:conversationId/read',    ...protect, messagingController.markAsRead);
router.patch('/messages/conversations/:conversationId/archive', ...protect, messagingController.archiveConversation);
router.patch('/messages/conversations/:conversationId/restore', ...protect, messagingController.restoreConversation);

// Notifications (In-App Notification Center)
router.get('/notifications',                       ...protect, notificationController.list);
router.get('/notifications/unread-count',          ...protect, notificationController.getUnreadCount);
router.patch('/notifications/read-all',            ...protect, notificationController.markAllAsRead);
router.patch('/notifications/:notificationId/read', ...protect, notificationController.markAsRead);

// Analytics, Reports, Profile & Settings (Phase 8)
router.get('/analytics/overview',          ...protect, analyticsController.getOverview);
router.get('/analytics/courses',           ...protect, analyticsController.getCoursesAnalytics);
router.get('/analytics/courses/:courseId', ...protect, analyticsController.getCourseAnalyticsById);
router.get('/analytics/learners',          ...protect, analyticsController.getLearnersAnalytics);
router.get('/analytics/assessments',       ...protect, analyticsController.getAssessmentsAnalytics);
router.get('/analytics/attendance',        ...protect, analyticsController.getAttendanceAnalytics);

router.get('/reports/course-performance',     ...protect, analyticsController.getCoursePerformanceReport);
router.get('/reports/learner-progress',       ...protect, analyticsController.getLearnerProgressReport);
router.get('/reports/assignment-performance', ...protect, analyticsController.getAssignmentPerformanceReport);
router.get('/reports/quiz-performance',       ...protect, analyticsController.getQuizPerformanceReport);
router.get('/reports/attendance',             ...protect, analyticsController.getAttendanceReport);

router.get('/profile',  ...protect, analyticsController.getProfile);
router.put('/profile',  ...protect, analyticsController.updateProfile);
router.get('/settings', ...protect, analyticsController.getSettings);
router.put('/settings', ...protect, analyticsController.updateSettings);

export default router;
