import { Router } from 'express';
import { learnerWorkspaceController } from '../controllers/learnerWorkspaceController.js';
import { learnerPracticeController } from '../controllers/learnerPracticeController.js';
import { learnerAiController } from '../controllers/learnerAiController.js';
import { learnerExperienceController } from '../controllers/learnerExperienceController.js';

// Phase 2 learner experience API. Mounted inside the authenticated learner
// router, so every endpoint inherits authenticate + requireTenant + LEARNER role.
const router = Router();

// ---------------------------------------------------------------------------
// Study planner
// ---------------------------------------------------------------------------
router.get('/planner/overview', learnerWorkspaceController.plannerOverview);
router.get('/planner/sessions', learnerWorkspaceController.listSessions);
router.post('/planner/sessions', learnerWorkspaceController.createSession);
router.patch('/planner/sessions/:sessionId', learnerWorkspaceController.updateSession);
router.post('/planner/sessions/:sessionId/complete', learnerWorkspaceController.completeSession);
router.delete('/planner/sessions/:sessionId', learnerWorkspaceController.deleteSession);
router.put('/planner/goal', learnerWorkspaceController.saveGoal);

// ---------------------------------------------------------------------------
// Notes and bookmarks
// ---------------------------------------------------------------------------
router.get('/notes', learnerWorkspaceController.listNotes);
router.post('/notes', learnerWorkspaceController.createNote);
router.patch('/notes/:noteId', learnerWorkspaceController.updateNote);
router.delete('/notes/:noteId', learnerWorkspaceController.deleteNote);

router.get('/bookmarks', learnerWorkspaceController.listBookmarks);
router.post('/bookmarks', learnerWorkspaceController.createBookmark);
router.delete('/bookmarks/:bookmarkId', learnerWorkspaceController.deleteBookmark);

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------
router.get('/calendar', learnerWorkspaceController.calendar);

// ---------------------------------------------------------------------------
// Flashcards (specific paths before /flashcards/:deckId)
// ---------------------------------------------------------------------------
router.get('/flashcards', learnerPracticeController.flashcardsOverview);
router.post('/flashcards', learnerPracticeController.createDeck);
router.patch('/flashcards/cards/:cardId', learnerPracticeController.updateCard);
router.delete('/flashcards/cards/:cardId', learnerPracticeController.deleteCard);
router.post('/flashcards/cards/:cardId/review', learnerPracticeController.reviewCard);
router.get('/flashcards/:deckId', learnerPracticeController.getDeck);
router.patch('/flashcards/:deckId', learnerPracticeController.updateDeck);
router.delete('/flashcards/:deckId', learnerPracticeController.deleteDeck);
router.get('/flashcards/:deckId/queue', learnerPracticeController.studyQueue);
router.post('/flashcards/:deckId/cards', learnerPracticeController.createCard);

// ---------------------------------------------------------------------------
// Practice zone
// ---------------------------------------------------------------------------
router.get('/practice/overview', learnerPracticeController.practiceOverview);
router.post('/practice/sessions', learnerPracticeController.createPracticeSession);
router.get('/practice/sessions/:sessionId', learnerPracticeController.getPracticeSession);
router.post('/practice/sessions/:sessionId/answer', learnerPracticeController.answerPracticeQuestion);
router.post('/practice/sessions/:sessionId/complete', learnerPracticeController.completePracticeSession);

// ---------------------------------------------------------------------------
// Course discussions
// ---------------------------------------------------------------------------
router.get('/discussions', learnerPracticeController.listThreads);
router.post('/discussions', learnerPracticeController.createThread);
router.post('/discussions/likes', learnerPracticeController.toggleLike);
router.post('/discussions/reports', learnerPracticeController.reportContent);
router.delete('/discussions/replies/:replyId', learnerPracticeController.deleteReply);
router.get('/discussions/:threadId', learnerPracticeController.getThread);
router.patch('/discussions/:threadId', learnerPracticeController.updateThread);
router.delete('/discussions/:threadId', learnerPracticeController.deleteThread);
router.post('/discussions/:threadId/replies', learnerPracticeController.addReply);

// ---------------------------------------------------------------------------
// Advanced video timestamp bookmarks
// ---------------------------------------------------------------------------
router.get('/lessons/:lessonId/video-bookmarks', learnerPracticeController.listVideoBookmarks);
router.post('/lessons/:lessonId/video-bookmarks', learnerPracticeController.addVideoBookmark);
router.delete(
  '/lessons/:lessonId/video-bookmarks/:bookmarkId',
  learnerPracticeController.deleteVideoBookmark
);

// ---------------------------------------------------------------------------
// AI practice generator, summarizer and learning path
// ---------------------------------------------------------------------------
router.get('/ai/practice-sets', learnerAiController.listPracticeSets);
router.post('/ai/practice-sets', learnerAiController.generatePracticeSet);
router.get('/ai/practice-sets/:setId', learnerAiController.getPracticeSet);
router.delete('/ai/practice-sets/:setId', learnerAiController.deletePracticeSet);
router.post('/ai/practice-sets/:setId/start', learnerAiController.startPracticeFromSet);
router.post('/ai/summarize', learnerAiController.summarize);
router.get('/learning-path', learnerAiController.learningPath);

// ---------------------------------------------------------------------------
// Achievements, streak and leaderboard
// ---------------------------------------------------------------------------
router.get('/achievements', learnerExperienceController.achievements);
router.get('/streak', learnerExperienceController.streak);
router.get('/leaderboard', learnerExperienceController.leaderboard);
router.put('/leaderboard/settings', learnerExperienceController.updateLeaderboardSettings);

// ---------------------------------------------------------------------------
// Global learning search
// ---------------------------------------------------------------------------
router.get('/search', learnerExperienceController.search);
router.get('/search/recent', learnerExperienceController.recentSearches);
router.delete('/search/recent', learnerExperienceController.clearSearches);

// ---------------------------------------------------------------------------
// Personal document library
// ---------------------------------------------------------------------------
router.get('/documents', learnerExperienceController.listDocuments);
router.post('/documents', learnerExperienceController.uploadDocument);
router.get('/documents/:documentId/download', learnerExperienceController.downloadDocument);
router.delete('/documents/:documentId', learnerExperienceController.deleteDocument);

// ---------------------------------------------------------------------------
// Accessibility preferences and course feedback
// ---------------------------------------------------------------------------
router.get('/accessibility', learnerExperienceController.getAccessibility);
router.put('/accessibility', learnerExperienceController.saveAccessibility);

router.get('/feedback', learnerExperienceController.myFeedback);
router.get('/feedback/courses', learnerExperienceController.feedbackCourses);
router.post('/feedback', learnerExperienceController.submitFeedback);

// ---------------------------------------------------------------------------
// Offline support
// ---------------------------------------------------------------------------
router.get('/offline', learnerExperienceController.offlineManifest);
router.get('/offline/lessons/:lessonId', learnerExperienceController.offlineLesson);
router.post('/offline/downloads', learnerExperienceController.recordDownload);
router.delete('/offline/downloads', learnerExperienceController.removeDownload);

export default router;
