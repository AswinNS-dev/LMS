import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  BarChart3,
  Calendar,
  Edit3,
  Eye,
  EyeOff,
  ListPlus,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuizFormModal } from '../components/assessments/QuizFormModal';
import { QuizStatusBadge } from '../components/assessments/QuizStatusBadge';
import { formatDateTime } from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  IconButton,
} from '../components/shared/ui';

export function QuizDetails() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuizById(quizId);
      if (!res.success || !res.data?.quiz) {
        setError(res.message || 'Quiz not found or access denied.');
        setLoading(false);
        return;
      }
      setQuiz(res.data.quiz);
    } catch {
      setError('Unable to load quiz details right now.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const handleSaveEdit = async (payload) => {
    const res = await instructorApi.updateQuiz(quizId, payload);
    if (res.success) {
      setBanner({ variant: 'success', message: 'Quiz configuration updated.' });
      await loadQuiz();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState || !quiz) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'publish') {
        const res = await instructorApi.toggleQuizPublish(quiz.id, confirmState.nextPublished);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Unable to update publication status.' });
        } else {
          setBanner({
            variant: 'success',
            message: confirmState.nextPublished
              ? 'Quiz published to learners.'
              : 'Quiz moved to Draft.',
          });
          await loadQuiz();
        }
      } else if (confirmState.type === 'remove') {
        const res = await instructorApi.deleteOrArchiveQuiz(quiz.id);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Unable to archive or delete quiz.' });
        } else if (res.data?.action === 'DELETED') {
          navigate('/instructor/assessments', { replace: true });
          return;
        } else {
          setBanner({ variant: 'success', message: 'Quiz archived safely.' });
          await loadQuiz();
        }
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '300px' }} />
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="inst-page">
        <Link to="/instructor/assessments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quizzes
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Quiz not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadQuiz}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const isArchived = quiz.status === 'ARCHIVED';

  return (
    <div className="inst-page">
      <div>
        <Link to="/instructor/assessments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quizzes
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <div className="inst-asg-detail-meta-row">
            <span className="inst-asg-course-pill">{quiz.courseTitle}</span>
            <QuizStatusBadge status={quiz.status} type="quiz" />
            {quiz.pendingEvaluations > 0 && (
              <Badge variant="warning">{quiz.pendingEvaluations} pending manual grading</Badge>
            )}
          </div>
          <h1 className="inst-asg-heading">{quiz.title}</h1>
        </div>

        <div className="inst-page-header-actions">
          <Button variant="secondary" onClick={() => setShowEditModal(true)}>
            <Edit3 size={15} />
            Settings
          </Button>

          {isArchived ? (
            <Button
              variant="secondary"
              onClick={() =>
                setConfirmState({
                  type: 'publish',
                  nextPublished: false,
                  title: 'Restore Quiz to Draft',
                  message: `Restore "${quiz.title}" from Archived back to Draft?`,
                  details: 'Review questions and schedule before re-publishing.',
                  confirmLabel: 'Restore to Draft',
                  variant: 'primary',
                })
              }
            >
              <RotateCcw size={15} />
              Restore to Draft
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() =>
                setConfirmState({
                  type: 'publish',
                  nextPublished: !quiz.isPublished,
                  title: quiz.isPublished ? 'Move Quiz to Draft' : 'Publish Quiz',
                  message: quiz.isPublished
                    ? `Move "${quiz.title}" back to Draft?`
                    : `Publish "${quiz.title}" to enrolled learners?`,
                  details: quiz.isPublished
                    ? 'Existing learner attempts stay preserved.'
                    : `${quiz.questionCount} question(s), ${quiz.totalMarks} total marks, ${quiz.durationMinutes} minute limit.`,
                  confirmLabel: quiz.isPublished ? 'Move to Draft' : 'Publish',
                  variant: 'primary',
                })
              }
            >
              {quiz.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
              {quiz.isPublished ? 'Move to Draft' : 'Publish'}
            </Button>
          )}

          <Button
            variant="destructive"
            onClick={() =>
              setConfirmState({
                type: 'remove',
                title: quiz.attemptCount > 0 ? 'Archive Quiz' : 'Delete Quiz',
                message:
                  quiz.attemptCount > 0
                    ? `Archive "${quiz.title}"?`
                    : `Delete "${quiz.title}" permanently?`,
                details:
                  quiz.attemptCount > 0
                    ? `${quiz.attemptCount} learner attempt(s) exist, so the quiz will be archived safely.`
                    : 'No attempts exist yet. This cannot be undone.',
                confirmLabel: quiz.attemptCount > 0 ? 'Archive' : 'Delete',
                variant: 'destructive',
              })
            }
          >
            {quiz.attemptCount > 0 ? <Archive size={15} /> : <Trash2 size={15} />}
            {quiz.attemptCount > 0 ? 'Archive' : 'Delete'}
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss notification" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      {/* Action Shortcuts */}
      <div className="inst-page-header-actions">
        <Button as={Link} to={`/instructor/assessments/${quiz.id}/questions`} variant="primary">
          <ListPlus size={15} />
          Question Builder ({quiz.questionCount})
        </Button>
        <Button as={Link} to={`/instructor/assessments/${quiz.id}/attempts`} variant="secondary">
          <Users size={15} />
          Learner Attempts ({quiz.attemptCount})
        </Button>
        <Button as={Link} to={`/instructor/assessments/${quiz.id}/results`} variant="secondary">
          <BarChart3 size={15} />
          Results & Analytics
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="inst-quiz-kpi-grid">
        <Card compact>
          <span className="inst-asg-kpi-label">Total Marks</span>
          <div className="inst-asg-kpi-value">{quiz.totalMarks}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Questions</span>
          <div className="inst-asg-kpi-value">{quiz.questionCount}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Duration</span>
          <div className="inst-asg-kpi-value">{quiz.durationMinutes} mins</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Passing Score</span>
          <div className="inst-asg-kpi-value">{quiz.passingPercentage}%</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Max Attempts</span>
          <div className="inst-asg-kpi-value">{quiz.maxAttempts}</div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assessment Overview & Availability Window</CardTitle>
          <CardDescription>
            Created {formatDateTime(quiz.createdAt)} · Updated {formatDateTime(quiz.updatedAt)}
          </CardDescription>
        </CardHeader>

        <div className="inst-asg-detail-sections">
          <div className="inst-asg-detail-section">
            <h4>Description</h4>
            <p className="inst-asg-prose">{quiz.description || 'No description provided.'}</p>
          </div>

          <div className="inst-asg-detail-stats">
            <div>
              <span className="inst-asg-kpi-label">Available From</span>
              <div className="inst-asg-detail-date">
                <Calendar size={14} />
                {quiz.availableFrom ? formatDateTime(quiz.availableFrom) : 'Immediate'}
              </div>
            </div>
            <div>
              <span className="inst-asg-kpi-label">Available Until</span>
              <div className="inst-asg-detail-date">
                <Calendar size={14} />
                {quiz.availableUntil ? formatDateTime(quiz.availableUntil) : 'No end deadline'}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {showEditModal && (
        <QuizFormModal
          initialData={quiz}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
        />
      )}

      {confirmState && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          details={confirmState.details}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          loading={actionLoading}
          onConfirm={executeConfirmedAction}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
