import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  Search,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuizStatusBadge } from '../components/assessments/QuizStatusBadge';
import {
  formatDateTime,
  formatDurationSeconds,
  paginateItems,
} from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  FormAlert,
  Input,
  Select,
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/shared/ui';

const PAGE_SIZE = 12;

export function AssessmentGrading() {
  const [attempts, setAttempts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [summary, setSummary] = useState({
    totalQuizzes: 0,
    totalAttempts: 0,
    completedAttempts: 0,
    pendingEvaluations: 0,
    averageScore: null,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('PENDING_EVALUATION');
  const [courseId, setCourseId] = useState('ALL');
  const [quizId, setQuizId] = useState('ALL');
  const [publishedFilter, setPublishedFilter] = useState('ALL');
  const [sort, setSort] = useState('started_desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, courseId, quizId, publishedFilter, sort]);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAssessmentGradingQueue({
        status,
        courseId,
        quizId,
        publishedFilter,
        search: debouncedSearch,
        sort,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load assessment grading queue.');
        setLoading(false);
        return;
      }
      setAttempts(res.data.attempts || []);
      setCourses(res.data.courses || []);
      setQuizzes(res.data.quizzes || []);
      if (res.data.summary) setSummary(res.data.summary);
    } catch {
      setError('Unable to load assessment grading queue right now.');
    } finally {
      setLoading(false);
    }
  }, [status, courseId, quizId, publishedFilter, debouncedSearch, sort]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleCourseChange = (nextCourseId) => {
    setCourseId(nextCourseId);
    if (nextCourseId !== 'ALL' && quizId !== 'ALL') {
      const q = quizzes.find((item) => item.id === quizId);
      if (q && q.courseId !== nextCourseId) {
        setQuizId('ALL');
      }
    }
  };

  const hasNonDefaultFilters = Boolean(
    searchInput.trim() ||
      status !== 'ALL' ||
      courseId !== 'ALL' ||
      quizId !== 'ALL' ||
      publishedFilter !== 'ALL' ||
      sort !== 'started_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setCourseId('ALL');
    setQuizId('ALL');
    setPublishedFilter('ALL');
    setSort('started_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(attempts, page, PAGE_SIZE), [attempts, page]);

  return (
    <div className="inst-page">
      <div>
        <Link to="/instructor/assessments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quizzes
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Assessment Manual Grading Queue</h1>
          <p className="inst-asg-subheading">
            Evaluate descriptive quiz responses, verify auto-graded objective scores, and publish final attempt results.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/assessments" variant="secondary">
            <FileText size={15} />
            Manage Quizzes
          </Button>
        </div>
      </div>

      <div className="inst-quiz-kpi-grid">
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Pending Evaluation</span>
            <span className="inst-asg-kpi-icon tone-warning">
              <Clock size={15} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.pendingEvaluations}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Completed Attempts</span>
            <span className="inst-asg-kpi-icon tone-success">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.completedAttempts}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Total Attempts</span>
            <span className="inst-asg-kpi-icon tone-info">
              <CheckSquare size={15} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.totalAttempts}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Total Quizzes</span>
            <span className="inst-asg-kpi-icon tone-accent">
              <FileText size={15} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.totalQuizzes}</div>
        </Card>
      </div>

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              placeholder="Search learner, email, or quiz..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="inst-search-input"
              aria-label="Search assessment grading queue"
            />
          </div>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="PENDING_EVALUATION">Pending Manual Grading</option>
            <option value="GRADED">Graded</option>
            <option value="AUTO_GRADED">Auto Graded</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ALL">All Attempts</option>
          </Select>

          <Select
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            aria-label="Filter by course"
          >
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Select value={quizId} onChange={(e) => setQuizId(e.target.value)} aria-label="Filter by quiz">
            <option value="ALL">All Quizzes</option>
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
              </option>
            ))}
          </Select>

          <Select
            value={publishedFilter}
            onChange={(e) => setPublishedFilter(e.target.value)}
            aria-label="Filter by result visibility"
          >
            <option value="ALL">All Results</option>
            <option value="PUBLISHED">Result Published</option>
            <option value="UNPUBLISHED">Result Unpublished</option>
          </Select>

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort attempts">
            <option value="started_desc">Started (Newest)</option>
            <option value="started_asc">Started (Oldest)</option>
            <option value="submitted_desc">Submitted (Newest)</option>
            <option value="score_desc">Highest Score</option>
            <option value="score_asc">Lowest Score</option>
            <option value="learner_asc">Learner (A–Z)</option>
          </Select>

          {hasNonDefaultFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Show All / Clear
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <Card className="inst-skeleton" style={{ height: '240px' }} />
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadQueue}>
              Retry
            </Button>
          </div>
        </Card>
      ) : attempts.length === 0 ? (
        <Card className="inst-empty-state">
          <CheckSquare size={32} className="inst-empty-icon" />
          <h3>No attempts match this queue</h3>
          <p className="inst-text-muted">
            {status === 'PENDING_EVALUATION' && !searchInput.trim() && courseId === 'ALL' && quizId === 'ALL'
              ? 'All descriptive quiz responses have been evaluated.'
              : 'Try clearing or widening your filters to view other attempts.'}
          </p>
          {hasNonDefaultFilters && (
            <div style={{ marginTop: '1rem' }}>
              <Button variant="secondary" onClick={handleClearFilters}>
                View All Attempts
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="inst-asg-table-card">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Learner</TableHeaderCell>
                  <TableHeaderCell>Quiz & Course</TableHeaderCell>
                  <TableHeaderCell>Attempt</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Submitted / Duration</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Result</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.items.map((a) => {
                  const isFinalized = a.status === 'GRADED' || a.status === 'AUTO_GRADED';
                  const pct =
                    isFinalized && a.totalMarks > 0
                      ? Math.round((a.finalMarks / a.totalMarks) * 1000) / 10
                      : null;
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="inst-asg-cell-primary">
                          {a.learnerFirstName} {a.learnerLastName}
                        </div>
                        <div className="inst-asg-cell-sub">{a.learnerEmail}</div>
                      </TableCell>
                      <TableCell>
                        <Link to={`/instructor/assessments/${a.quizId}`} className="inst-asg-table-link">
                          {a.quizTitle}
                        </Link>
                        <div className="inst-asg-cell-sub">{a.courseTitle}</div>
                      </TableCell>
                      <TableCell>
                        <strong>#{a.attemptNumber}</strong>
                      </TableCell>
                      <TableCell>
                        <QuizStatusBadge status={a.status} type="attempt" />
                      </TableCell>
                      <TableCell className="inst-asg-cell-sub">
                        <div className="inst-asg-inline-date">
                          <Calendar size={12} />
                          {a.submittedAt ? formatDateTime(a.submittedAt) : formatDateTime(a.startedAt)}
                        </div>
                        <div className="inst-asg-inline-date" style={{ marginTop: '2px' }}>
                          <Clock size={12} />
                          {formatDurationSeconds(a.durationSeconds)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {a.status === 'PENDING_EVALUATION' ? (
                          <div>
                            <div className="inst-asg-cell-primary">Auto: {a.autoMarks} · Manual: Pending</div>
                            <div className="inst-asg-cell-sub">Max: {a.totalMarks}</div>
                          </div>
                        ) : (
                          <div>
                            <div className="inst-asg-cell-primary">
                              {a.finalMarks} / {a.totalMarks}{' '}
                              {pct !== null && <span className="inst-text-muted">({pct}%)</span>}
                            </div>
                            <div className="inst-asg-cell-sub">
                              Auto: {a.autoMarks} · Manual: {a.manualMarks}
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {a.resultPublished ? (
                          <Badge variant="success">Published</Badge>
                        ) : (
                          <Badge variant="neutral">Hidden</Badge>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <TableActions>
                          <Button
                            as={Link}
                            to={`/instructor/attempts/${a.id}`}
                            variant={a.status === 'PENDING_EVALUATION' ? 'primary' : 'secondary'}
                            size="sm"
                          >
                            {a.status === 'PENDING_EVALUATION' ? 'Evaluate' : 'Review'}
                          </Button>
                        </TableActions>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {paginated.totalPages > 1 && (
            <div className="inst-table-pagination">
              <span>
                Showing page {paginated.safePage} of {paginated.totalPages} ({attempts.length} attempt
                {attempts.length !== 1 ? 's' : ''})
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
        </Card>
      )}
    </div>
  );
}
