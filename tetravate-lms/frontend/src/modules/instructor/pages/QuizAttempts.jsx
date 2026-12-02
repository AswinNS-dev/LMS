import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, Search, Users } from 'lucide-react';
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

export function QuizAttempts() {
  const { quizId } = useParams();

  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('ALL');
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
  }, [debouncedSearch, status, publishedFilter, sort]);

  const loadAttempts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuizAttempts(quizId, {
        status,
        publishedFilter,
        search: debouncedSearch,
        sort,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load quiz attempts.');
        setLoading(false);
        return;
      }
      setQuiz(res.data.quiz);
      setAttempts(res.data.attempts || []);
    } catch {
      setError('Unable to load quiz attempts right now.');
    } finally {
      setLoading(false);
    }
  }, [quizId, status, publishedFilter, debouncedSearch, sort]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  const hasFilters = Boolean(
    searchInput.trim() || status !== 'ALL' || publishedFilter !== 'ALL' || sort !== 'started_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setPublishedFilter('ALL');
    setSort('started_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(attempts, page, PAGE_SIZE), [attempts, page]);

  return (
    <div className="inst-page">
      <div>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quiz Overview
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">
            {quiz ? `${quiz.title} — Learner Attempts` : 'Quiz Attempts'}
          </h1>
          {quiz && (
            <p className="inst-asg-subheading">
              Total Marks: <strong>{quiz.totalMarks}</strong> · Passing:{' '}
              <strong>{quiz.passingPercentage}%</strong> · {attempts.length} matching attempt
              {attempts.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to={`/instructor/assessments/${quizId}/results`} variant="secondary">
            Results & Analytics
          </Button>
        </div>
      </div>

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              placeholder="Search learner name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="inst-search-input"
              aria-label="Search attempts"
            />
          </div>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="ALL">All Statuses</option>
            <option value="PENDING_EVALUATION">Pending Manual Grading</option>
            <option value="GRADED">Graded</option>
            <option value="AUTO_GRADED">Auto Graded</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="TIMED_OUT">Timed Out</option>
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

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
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
            <Button variant="secondary" onClick={loadAttempts}>
              Retry
            </Button>
          </div>
        </Card>
      ) : attempts.length === 0 ? (
        <Card className="inst-empty-state">
          <Users size={32} className="inst-empty-icon" />
          <h3>{hasFilters ? 'No matching attempts' : 'No attempts recorded yet'}</h3>
          <p className="inst-text-muted">
            {hasFilters
              ? 'Adjust your filters to see other learner attempts.'
              : 'Learner quiz attempts will appear here once enrolled learners begin the quiz.'}
          </p>
          {hasFilters && (
            <div style={{ marginTop: '1rem' }}>
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filters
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
                  <TableHeaderCell>Attempt</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Submitted / Duration</TableHeaderCell>
                  <TableHeaderCell>Score Breakdown</TableHeaderCell>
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
                        <strong>#{a.attemptNumber}</strong>
                      </TableCell>
                      <TableCell>
                        <QuizStatusBadge status={a.status} type="attempt" />
                      </TableCell>
                      <TableCell className="inst-asg-cell-sub">
                        <div className="inst-asg-inline-date">
                          <Calendar size={12} />
                          {a.submittedAt ? formatDateTime(a.submittedAt) : `Started ${formatDateTime(a.startedAt)}`}
                        </div>
                        <div className="inst-asg-inline-date" style={{ marginTop: '2px' }}>
                          <Clock size={12} />
                          {formatDurationSeconds(a.durationSeconds)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {a.status === 'IN_PROGRESS' ? (
                          <span className="inst-text-muted">In progress</span>
                        ) : a.status === 'PENDING_EVALUATION' ? (
                          <div>
                            <div className="inst-asg-cell-primary">
                              Auto: {a.autoMarks} · Manual: Pending
                            </div>
                            <div className="inst-asg-cell-sub">
                              Max: {a.totalMarks} marks
                            </div>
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
                          <Badge variant="success">
                            <CheckCircle2 size={12} /> Published
                          </Badge>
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
