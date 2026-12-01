import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Award,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Database,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuizFormModal } from '../components/assessments/QuizFormModal';
import { QuizStatusBadge } from '../components/assessments/QuizStatusBadge';
import { formatDateTime, paginateItems } from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FormAlert,
  IconButton,
  Input,
  Select,
  Tooltip,
} from '../components/shared/ui';

const PAGE_SIZE = 9;

export function Quizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [summary, setSummary] = useState({
    totalQuizzes: 0,
    publishedQuizzes: 0,
    totalAttempts: 0,
    completedAttempts: 0,
    pendingEvaluations: 0,
    averageScore: null,
    passRate: null,
  });
  const [courses, setCourses] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState('created_desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, courseId, status, sort]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuizzes({
        search: debouncedSearch,
        courseId,
        status,
        sort,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load quizzes.');
        setLoading(false);
        return;
      }
      setQuizzes(res.data.quizzes || []);
      if (res.data.summary) setSummary(res.data.summary);
      setCourses(res.data.courses || []);
    } catch {
      setError('Unable to load quizzes right now.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, courseId, status, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveQuiz = async (payload) => {
    const res = editingQuiz
      ? await instructorApi.updateQuiz(editingQuiz.id, payload)
      : await instructorApi.createQuiz(payload);
    if (res.success) {
      setBanner({
        variant: 'success',
        message: editingQuiz ? 'Quiz configuration updated.' : 'Quiz created as Draft.',
      });
      await loadData();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'publish') {
        const res = await instructorApi.toggleQuizPublish(
          confirmState.quiz.id,
          confirmState.nextPublished
        );
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Cannot update quiz publication.' });
        } else {
          setBanner({
            variant: 'success',
            message: confirmState.nextPublished
              ? `"${confirmState.quiz.title}" is now published.`
              : `"${confirmState.quiz.title}" moved to Draft.`,
          });
          await loadData();
        }
      } else if (confirmState.type === 'remove') {
        const res = await instructorApi.deleteOrArchiveQuiz(confirmState.quiz.id);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Cannot remove quiz.' });
        } else {
          const archived = res.data?.action === 'ARCHIVED';
          setBanner({
            variant: 'success',
            message: archived
              ? `"${confirmState.quiz.title}" has attempt history and was archived.`
              : `"${confirmState.quiz.title}" was deleted.`,
          });
          await loadData();
        }
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  const hasFilters = Boolean(
    searchInput.trim() || courseId !== 'ALL' || status !== 'ALL' || sort !== 'created_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setStatus('ALL');
    setSort('created_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(quizzes, page, PAGE_SIZE), [quizzes, page]);

  const kpiCards = [
    { label: 'Total Quizzes', value: summary.totalQuizzes, icon: FileText, tone: 'accent' },
    { label: 'Published', value: summary.publishedQuizzes, icon: CheckCircle2, tone: 'success' },
    { label: 'Total Attempts', value: summary.totalAttempts, icon: Users, tone: 'info' },
    {
      label: 'Pending Grading',
      value: summary.pendingEvaluations,
      icon: Clock,
      tone: summary.pendingEvaluations > 0 ? 'warning' : 'neutral',
    },
    {
      label: 'Avg Score',
      value: summary.averageScore !== null && summary.averageScore !== undefined ? summary.averageScore : '—',
      icon: Award,
      tone: 'accent',
    },
    {
      label: 'Pass Rate',
      value: summary.passRate !== null && summary.passRate !== undefined ? `${summary.passRate}%` : '—',
      icon: BarChart3,
      tone: 'success',
    },
  ];

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Quizzes & Assessments</h1>
          <p className="inst-asg-subheading">
            Configure timed quizzes, author objective and descriptive questions, and monitor learner performance.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/assessments/question-bank" variant="secondary">
            <Database size={15} />
            Question Bank
          </Button>
          <Button as={Link} to="/instructor/assessments/grading" variant="secondary">
            <CheckSquare size={15} />
            Grading Queue ({summary.pendingEvaluations || 0})
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEditingQuiz(null);
              setModalOpen(true);
            }}
            disabled={courses.length === 0}
          >
            <Plus size={15} />
            Create Quiz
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

      <div className="inst-quiz-kpi-grid">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} compact className="inst-asg-kpi-card">
              <div className="inst-asg-kpi-top">
                <span className="inst-asg-kpi-label">{item.label}</span>
                <span className={`inst-asg-kpi-icon tone-${item.tone}`}>
                  <Icon size={15} />
                </span>
              </div>
              <div className="inst-asg-kpi-value">{item.value}</div>
            </Card>
          );
        })}
      </div>

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search quizzes or courses..."
              className="inst-search-input"
              aria-label="Search quizzes"
            />
          </div>

          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Filter by course">
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </Select>

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort quizzes">
            <option value="created_desc">Newest First</option>
            <option value="created_asc">Oldest First</option>
            <option value="title_asc">Title (A–Z)</option>
            <option value="marks_desc">Highest Total Marks</option>
            <option value="attempts_desc">Most Attempts</option>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="inst-asg-grid">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="inst-skeleton" style={{ height: '235px' }} />
          ))}
        </div>
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadData}>
              Retry
            </Button>
          </div>
        </Card>
      ) : quizzes.length === 0 ? (
        <Card className="inst-empty-state">
          <ClipboardCheck size={32} className="inst-empty-icon" />
          <h3>{hasFilters ? 'No quizzes match your filters' : 'No quizzes created yet'}</h3>
          <p className="inst-text-muted">
            {hasFilters
              ? 'Try clearing or adjusting your active search and filters.'
              : 'Create a quiz and add questions from the question builder or question bank.'}
          </p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
            {hasFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingQuiz(null);
                  setModalOpen(true);
                }}
                disabled={courses.length === 0}
              >
                <Plus size={15} />
                Create Quiz
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="inst-asg-grid">
            {paginated.items.map((q) => {
              const isArchived = q.status === 'ARCHIVED';
              return (
                <Card key={q.id} className="inst-asg-card">
                  <div className="inst-asg-card-header">
                    <span className="inst-asg-course-name" title={q.courseTitle}>
                      {q.courseTitle}
                    </span>
                    <QuizStatusBadge status={q.status} type="quiz" />
                  </div>

                  <div className="inst-asg-card-body">
                    <Link to={`/instructor/assessments/${q.id}`} className="inst-asg-card-title">
                      {q.title}
                    </Link>
                    <p className="inst-asg-card-desc">
                      {q.description || 'No overview description provided.'}
                    </p>
                  </div>

                  <div className="inst-asg-card-meta">
                    <div className="inst-quiz-meta-grid">
                      <span>
                        Questions: <strong>{q.questionCount}</strong>
                      </span>
                      <span>
                        Marks: <strong>{q.totalMarks}</strong>
                      </span>
                      <span>
                        Duration: <strong>{q.durationMinutes}m</strong>
                      </span>
                      <span>
                        Pass: <strong>{q.passingPercentage}%</strong>
                      </span>
                      <span>
                        Attempts Limit: <strong>{q.maxAttempts}</strong>
                      </span>
                      <span>
                        Avg Score: <strong>{q.averageScore !== null ? q.averageScore : '—'}</strong>
                      </span>
                    </div>

                    {(q.availableFrom || q.availableUntil) && (
                      <div className="inst-asg-cell-sub">
                        Window: {q.availableFrom ? formatDateTime(q.availableFrom) : 'Immediate'} –{' '}
                        {q.availableUntil ? formatDateTime(q.availableUntil) : 'Open'}
                      </div>
                    )}

                    <div className="inst-asg-meta-stats">
                      <Badge variant="neutral">
                        {q.attemptCount} attempt{q.attemptCount !== 1 ? 's' : ''}
                      </Badge>
                      {q.pendingEvaluations > 0 && (
                        <Badge variant="warning">{q.pendingEvaluations} pending grading</Badge>
                      )}
                    </div>
                  </div>

                  <div className="inst-asg-card-footer">
                    <div className="inst-asg-card-links">
                      <Button as={Link} to={`/instructor/assessments/${q.id}`} variant="primary" size="sm">
                        Manage
                      </Button>
                      <Button
                        as={Link}
                        to={`/instructor/assessments/${q.id}/results`}
                        variant="secondary"
                        size="sm"
                      >
                        Results
                      </Button>
                    </div>

                    <div className="inst-asg-card-actions">
                      <Tooltip content="Edit quiz settings" placement="bottom">
                        <IconButton
                          aria-label="Edit quiz"
                          onClick={() => {
                            setEditingQuiz(q);
                            setModalOpen(true);
                          }}
                        >
                          <Edit3 size={14} />
                        </IconButton>
                      </Tooltip>

                      {isArchived ? (
                        <Tooltip content="Restore to Draft" placement="bottom">
                          <IconButton
                            aria-label="Restore quiz to draft"
                            onClick={() =>
                              setConfirmState({
                                type: 'publish',
                                quiz: q,
                                nextPublished: false,
                                title: 'Restore Quiz to Draft',
                                message: `Restore "${q.title}" from Archived back to Draft?`,
                                details: 'You can review questions and settings before publishing again.',
                                confirmLabel: 'Restore to Draft',
                                variant: 'primary',
                              })
                            }
                          >
                            <RotateCcw size={14} />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip content={q.isPublished ? 'Move to Draft' : 'Publish Quiz'} placement="bottom">
                          <IconButton
                            aria-label={q.isPublished ? 'Unpublish quiz' : 'Publish quiz'}
                            onClick={() =>
                              setConfirmState({
                                type: 'publish',
                                quiz: q,
                                nextPublished: !q.isPublished,
                                title: q.isPublished ? 'Move Quiz to Draft' : 'Publish Quiz',
                                message: q.isPublished
                                  ? `Move "${q.title}" back to Draft?`
                                  : `Publish "${q.title}" to enrolled learners?`,
                                details: q.isPublished
                                  ? 'Existing attempt records stay preserved.'
                                  : `Quiz contains ${q.questionCount} question(s) totaling ${q.totalMarks} marks.`,
                                confirmLabel: q.isPublished ? 'Move to Draft' : 'Publish',
                                variant: 'primary',
                              })
                            }
                          >
                            {q.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                          </IconButton>
                        </Tooltip>
                      )}

                      <Tooltip
                        content={q.attemptCount > 0 ? 'Archive Quiz' : 'Delete Quiz'}
                        placement="bottom"
                      >
                        <IconButton
                          aria-label={q.attemptCount > 0 ? 'Archive quiz' : 'Delete quiz'}
                          className="danger"
                          onClick={() =>
                            setConfirmState({
                              type: 'remove',
                              quiz: q,
                              title: q.attemptCount > 0 ? 'Archive Quiz' : 'Delete Quiz',
                              message:
                                q.attemptCount > 0
                                  ? `Archive "${q.title}"?`
                                  : `Delete "${q.title}" permanently?`,
                              details:
                                q.attemptCount > 0
                                  ? `This quiz has ${q.attemptCount} recorded attempt(s), so it will be archived safely.`
                                  : 'No attempts exist yet. This action cannot be undone.',
                              confirmLabel: q.attemptCount > 0 ? 'Archive' : 'Delete',
                              variant: 'destructive',
                            })
                          }
                        >
                          {q.attemptCount > 0 ? <Archive size={14} /> : <Trash2 size={14} />}
                        </IconButton>
                      </Tooltip>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {paginated.totalPages > 1 && (
            <div className="inst-table-pagination">
              <span>
                Showing page {paginated.safePage} of {paginated.totalPages} ({quizzes.length} quiz
                {quizzes.length !== 1 ? 'zes' : ''})
              </span>
              <div className="inst-pagination-controls">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <QuizFormModal
          courses={courses}
          initialData={editingQuiz}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveQuiz}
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
