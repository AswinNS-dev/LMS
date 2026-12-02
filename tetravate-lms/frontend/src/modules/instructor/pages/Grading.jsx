import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Search,
  Users,
} from 'lucide-react';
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

export function Grading() {
  const [submissions, setSubmissions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [summary, setSummary] = useState({
    totalAssignments: 0,
    totalSubmissions: 0,
    pendingEvaluations: 0,
    evaluatedSubmissions: 0,
    lateSubmissions: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [courseId, setCourseId] = useState('ALL');
  const [assignmentId, setAssignmentId] = useState('ALL');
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
  }, [debouncedSearch, status, courseId, assignmentId, publishedFilter, sort]);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getGradingQueue({
        status,
        courseId,
        assignmentId,
        publishedFilter,
        search: debouncedSearch,
        sort,
      });
      if (!res.success) {
        setError(res.message || 'Unable to load grading queue.');
        setLoading(false);
        return;
      }
      setSubmissions(res.data?.submissions || []);
      setCourses(res.data?.courses || []);
      setAssignments(res.data?.assignments || []);
      if (res.data?.summary) setSummary(res.data.summary);
    } catch {
      setError('Unable to load grading queue right now.');
    } finally {
      setLoading(false);
    }
  }, [status, courseId, assignmentId, publishedFilter, debouncedSearch, sort]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const handleCourseChange = (nextCourseId) => {
    setCourseId(nextCourseId);
    if (nextCourseId !== 'ALL' && assignmentId !== 'ALL') {
      const selected = assignments.find((a) => a.id === assignmentId);
      if (selected && selected.courseId !== nextCourseId) {
        setAssignmentId('ALL');
      }
    }
  };

  const hasNonDefaultFilters = Boolean(
    searchInput.trim() ||
      status !== 'ALL' ||
      courseId !== 'ALL' ||
      assignmentId !== 'ALL' ||
      publishedFilter !== 'ALL' ||
      sort !== 'submitted_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setCourseId('ALL');
    setAssignmentId('ALL');
    setPublishedFilter('ALL');
    setSort('submitted_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(submissions, page, PAGE_SIZE), [submissions, page]);

  const kpiCards = [
    {
      label: 'Pending Evaluation',
      value: summary.pendingEvaluations,
      icon: Clock,
      tone: summary.pendingEvaluations > 0 ? 'warning' : 'neutral',
    },
    { label: 'Evaluated', value: summary.evaluatedSubmissions, icon: CheckCircle2, tone: 'success' },
    {
      label: 'Late Submissions',
      value: summary.lateSubmissions,
      icon: Users,
      tone: summary.lateSubmissions > 0 ? 'error' : 'neutral',
    },
    { label: 'Total Submissions', value: summary.totalSubmissions, icon: ClipboardCheck, tone: 'info' },
    { label: 'Total Assignments', value: summary.totalAssignments, icon: FileText, tone: 'accent' },
  ];

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Assignment Grading</h1>
          <p className="inst-asg-subheading">
            Review learner submissions, record marks and feedback, and publish results across your courses.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/assignments" variant="secondary">
            <FileText size={15} />
            Manage Assignments
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="inst-asg-kpi-grid">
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

      {/* Filter Bar */}
      <Card compact className="inst-asg-filter-card">
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              placeholder="Search learner, email, or assignment..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="inst-search-input"
              aria-label="Search grading queue"
            />
          </div>

          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by submission status"
          >
            <option value="PENDING">Pending Review (All)</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="LATE">Late Submissions</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="RESUBMITTED">Resubmitted</option>
            <option value="GRADED">Graded</option>
            <option value="RESUBMISSION_REQUESTED">Resubmission Requested</option>
            <option value="ALL">All Submissions</option>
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

          <Select
            value={assignmentId}
            onChange={(e) => setAssignmentId(e.target.value)}
            aria-label="Filter by assignment"
          >
            <option value="ALL">All Assignments</option>
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </Select>

          <Select
            value={publishedFilter}
            onChange={(e) => setPublishedFilter(e.target.value)}
            aria-label="Filter by published results"
          >
            <option value="ALL">All Results</option>
            <option value="PUBLISHED">Result Published</option>
            <option value="UNPUBLISHED">Result Unpublished</option>
          </Select>

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort queue">
            <option value="submitted_desc">Submitted (Newest)</option>
            <option value="submitted_asc">Submitted (Oldest)</option>
            <option value="marks_desc">Highest Marks</option>
            <option value="marks_asc">Lowest Marks</option>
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
        <Card className="inst-skeleton" style={{ height: '250px' }} />
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={fetchQueue}>
              Retry
            </Button>
          </div>
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="inst-empty-state">
          <ClipboardCheck size={32} className="inst-empty-icon" />
          <h3>No submissions match this view</h3>
          <p className="inst-text-muted">
            {status === 'PENDING' && !searchInput.trim() && courseId === 'ALL' && assignmentId === 'ALL'
              ? 'All learner assignment submissions have been reviewed.'
              : 'Try broadening your status, course, assignment, or search filters.'}
          </p>
          {hasNonDefaultFilters && (
            <div style={{ marginTop: '1rem' }}>
              <Button variant="secondary" onClick={handleClearFilters}>
                View All Submissions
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
                  <TableHeaderCell>Assignment & Course</TableHeaderCell>
                  <TableHeaderCell>Attempt</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Submitted</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Result</TableHeaderCell>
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
                        <Link
                          to={`/instructor/assignments/${sub.assignmentId}`}
                          className="inst-asg-table-link"
                        >
                          {sub.assignmentTitle}
                        </Link>
                        <div className="inst-asg-cell-sub">{sub.courseTitle}</div>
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
                          <Badge variant="success">Published</Badge>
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
                            {isPending ? 'Grade' : 'Review'}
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
