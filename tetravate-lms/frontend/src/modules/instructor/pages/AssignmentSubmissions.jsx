import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, ClipboardCheck, Eye, Search, Users } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';
import { formatDateTime, paginateItems } from '../components/assignments/assignmentUtils';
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

export function AssignmentSubmissions() {
  const { assignmentId } = useParams();

  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [publishedFilter, setPublishedFilter] = useState('ALL');
  const [sort, setSort] = useState('submitted_desc');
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

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAssignmentSubmissions(assignmentId, {
        status,
        publishedFilter,
        search: debouncedSearch,
        sort,
      });
      if (!res.success) {
        setError(res.message || 'Unable to load submissions.');
        setLoading(false);
        return;
      }
      setAssignment(res.data?.assignment || null);
      setSubmissions(res.data?.submissions || []);
    } catch {
      setError('Unable to load submissions right now.');
    } finally {
      setLoading(false);
    }
  }, [assignmentId, status, publishedFilter, debouncedSearch, sort]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || status !== 'ALL' || publishedFilter !== 'ALL' || sort !== 'submitted_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setPublishedFilter('ALL');
    setSort('submitted_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(submissions, page, PAGE_SIZE), [submissions, page]);

  return (
    <div className="inst-page">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/instructor/assignments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Assignments
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          {assignment && (
            <div className="inst-asg-detail-meta-row">
              <span className="inst-asg-course-pill">{assignment.courseTitle}</span>
              <AssignmentStatusBadge status={assignment.status} type="assignment" />
            </div>
          )}
          <h1 className="inst-asg-heading">
            {assignment ? `${assignment.title} — Submissions` : 'Assignment Submissions'}
          </h1>
          {assignment && (
            <p className="inst-asg-subheading">
              Max Marks: <strong>{assignment.maxMarks}</strong> · Due{' '}
              <strong>{formatDateTime(assignment.dueDate)}</strong> · {assignment.submissionCount}{' '}
              total submission{assignment.submissionCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        <div className="inst-page-header-actions">
          {assignment && (
            <Button as={Link} to={`/instructor/assignments/${assignment.id}`} variant="secondary">
              <Eye size={15} />
              Assignment Brief
            </Button>
          )}
          <Button as={Link} to="/instructor/grading" variant="ghost">
            <ClipboardCheck size={15} />
            All Grading Queue
          </Button>
        </div>
      </div>

      <Card compact className="inst-asg-filter-card">
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              placeholder="Search learner name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="inst-search-input"
              aria-label="Search submissions by learner"
            />
          </div>

          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by submission status"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Review (All)</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="LATE">Late Submissions</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="RESUBMITTED">Resubmitted</option>
            <option value="GRADED">Graded</option>
            <option value="RESUBMISSION_REQUESTED">Resubmission Requested</option>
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

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort submissions">
            <option value="submitted_desc">Submitted (Newest)</option>
            <option value="submitted_asc">Submitted (Oldest)</option>
            <option value="marks_desc">Highest Marks</option>
            <option value="marks_asc">Lowest Marks</option>
            <option value="learner_asc">Learner (A–Z)</option>
          </Select>

          {hasActiveFilters && (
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
            <Button variant="secondary" onClick={loadSubmissions}>
              Retry
            </Button>
          </div>
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="inst-empty-state">
          <Users size={32} className="inst-empty-icon" />
          <h3>{hasActiveFilters ? 'No matching submissions' : 'No submissions yet'}</h3>
          <p className="inst-text-muted">
            {hasActiveFilters
              ? 'No learner submissions match the current filter selection.'
              : 'Learner submissions will appear here as soon as learners upload or submit their work.'}
          </p>
          {hasActiveFilters && (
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
                  <TableHeaderCell>Submitted</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Result Visibility</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.items.map((sub) => {
                  const isPending = ['SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED'].includes(
                    sub.status
                  );
                  return (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <div className="inst-asg-cell-primary">
                          {sub.learnerFirstName} {sub.learnerLastName}
                        </div>
                        <div className="inst-asg-cell-sub">{sub.learnerEmail}</div>
                      </TableCell>
                      <TableCell>
                        <div className="inst-asg-attempt-cell">
                          <span>#{sub.attemptNumber}</span>
                          {sub.isLate && <Badge variant="error">Late</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <AssignmentStatusBadge status={sub.status} type="submission" />
                      </TableCell>
                      <TableCell className="inst-asg-cell-sub">
                        <span className="inst-asg-inline-date">
                          <Calendar size={13} />
                          {formatDateTime(sub.submittedAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {sub.marksAwarded !== null ? (
                          <strong>
                            {sub.marksAwarded} / {sub.maxMarks}
                          </strong>
                        ) : (
                          <span className="inst-text-muted">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {sub.resultPublished ? (
                          <Badge variant="success">
                            <CheckCircle2 size={12} />
                            Published
                          </Badge>
                        ) : (
                          <Badge variant="neutral">Hidden</Badge>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <TableActions>
                          <Button
                            as={Link}
                            to={`/instructor/submissions/${sub.id}`}
                            variant={isPending ? 'primary' : 'secondary'}
                            size="sm"
                          >
                            {isPending ? 'Evaluate' : 'Review'}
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
                Showing page {paginated.safePage} of {paginated.totalPages} ({submissions.length}{' '}
                submission{submissions.length !== 1 ? 's' : ''})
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
