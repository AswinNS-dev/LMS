import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  FileText,
  Globe,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentFormModal } from '../components/assignments/AssignmentFormModal';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';
import { formatDateTime, paginateItems } from '../components/assignments/assignmentUtils';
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

export function MyAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({
    totalAssignments: 0,
    publishedAssignments: 0,
    totalSubmissions: 0,
    pendingEvaluations: 0,
    evaluatedSubmissions: 0,
    lateSubmissions: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [dueFilter, setDueFilter] = useState('ALL');
  const [sort, setSort] = useState('created_desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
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
  }, [debouncedSearch, courseId, status, dueFilter, sort]);

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAssignments({
        search: debouncedSearch,
        courseId,
        status,
        dueFilter,
        sort,
      });
      if (!res.success) {
        setError(res.message || 'Unable to load assignments.');
        setLoading(false);
        return;
      }
      setAssignments(res.data?.assignments || []);
      setCourses(res.data?.courses || []);
      if (res.data?.summary) setSummary(res.data.summary);
    } catch {
      setError('Unable to load assignments right now.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, courseId, status, dueFilter, sort]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const handleSave = async (payload) => {
    if (editingAssignment?.id) {
      const res = await instructorApi.updateAssignment(editingAssignment.id, payload);
      if (res.success) {
        setBanner({ variant: 'success', message: 'Assignment updated successfully.' });
        await fetchAssignments();
      }
      return res;
    }
    const res = await instructorApi.createAssignment(payload);
    if (res.success) {
      setBanner({ variant: 'success', message: 'Assignment created as draft.' });
      await fetchAssignments();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'publish') {
        const res = await instructorApi.toggleAssignmentPublish(
          confirmState.assignment.id,
          confirmState.nextPublished
        );
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Failed to update publication status.' });
        } else {
          setBanner({
            variant: 'success',
            message: confirmState.nextPublished
              ? `"${confirmState.assignment.title}" is now published to learners.`
              : `"${confirmState.assignment.title}" moved to Draft.`,
          });
          await fetchAssignments();
        }
      } else if (confirmState.type === 'remove') {
        const res = await instructorApi.deleteOrArchiveAssignment(confirmState.assignment.id);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Failed to remove assignment.' });
        } else {
          const archived = res.data?.action === 'ARCHIVED';
          setBanner({
            variant: 'success',
            message: archived
              ? `"${confirmState.assignment.title}" has submissions and was archived.`
              : `"${confirmState.assignment.title}" was deleted.`,
          });
          await fetchAssignments();
        }
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      courseId !== 'ALL' ||
      status !== 'ALL' ||
      dueFilter !== 'ALL' ||
      sort !== 'created_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setStatus('ALL');
    setDueFilter('ALL');
    setSort('created_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(assignments, page, PAGE_SIZE), [assignments, page]);

  const kpiCards = [
    { label: 'Total Assignments', value: summary.totalAssignments, icon: FileText, tone: 'accent' },
    { label: 'Published', value: summary.publishedAssignments, icon: CheckCircle2, tone: 'success' },
    {
      label: 'Pending Evaluation',
      value: summary.pendingEvaluations,
      icon: Clock,
      tone: summary.pendingEvaluations > 0 ? 'warning' : 'neutral',
    },
    { label: 'Evaluated', value: summary.evaluatedSubmissions, icon: ClipboardCheck, tone: 'info' },
    {
      label: 'Late Submissions',
      value: summary.lateSubmissions,
      icon: Users,
      tone: summary.lateSubmissions > 0 ? 'error' : 'neutral',
    },
  ];

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Assignments</h1>
          <p className="inst-asg-subheading">
            Author, publish, and manage assignment deliverables across your assigned courses.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/grading" variant="secondary">
            <ClipboardCheck size={15} />
            Grading Queue
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
            disabled={courses.length === 0}
          >
            <Plus size={15} />
            Create Assignment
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

      <Card compact className="inst-asg-filter-card">
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              placeholder="Search assignment or course..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="inst-search-input"
              aria-label="Search assignments"
            />
          </div>

          <Select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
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
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </Select>

          <Select
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value)}
            aria-label="Filter by due window"
          >
            <option value="ALL">All Due Dates</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="PAST_DUE">Past Due</option>
          </Select>

          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort assignments"
          >
            <option value="created_desc">Newest First</option>
            <option value="due_asc">Due Date (Earliest)</option>
            <option value="due_desc">Due Date (Latest)</option>
            <option value="title_asc">Title (A–Z)</option>
            <option value="max_marks_desc">Highest Marks</option>
          </Select>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="inst-asg-grid">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="inst-skeleton" style={{ height: '215px' }} />
          ))}
        </div>
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={fetchAssignments}>
              Retry
            </Button>
          </div>
        </Card>
      ) : assignments.length === 0 ? (
        <Card className="inst-empty-state">
          <FileText size={32} className="inst-empty-icon" />
          <h3>{hasActiveFilters ? 'No matching assignments' : 'No assignments yet'}</h3>
          <p className="inst-text-muted">
            {hasActiveFilters
              ? 'Try clearing or adjusting your active search and filters.'
              : 'Create your first course assignment to start receiving learner submissions.'}
          </p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
            {hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => setShowCreateModal(true)}
                disabled={courses.length === 0}
              >
                <Plus size={15} />
                Create Assignment
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="inst-asg-grid">
            {paginated.items.map((a) => {
              const isPastDue = new Date(a.dueDate) < new Date();
              const isArchived = a.status === 'ARCHIVED';
              return (
                <Card key={a.id} className="inst-asg-card">
                  <div className="inst-asg-card-header">
                    <span className="inst-asg-course-name" title={a.courseTitle}>
                      {a.courseTitle}
                    </span>
                    <div className="inst-asg-badges">
                      <AssignmentStatusBadge status={a.status} type="assignment" />
                    </div>
                  </div>

                  <div className="inst-asg-card-body">
                    <Link to={`/instructor/assignments/${a.id}`} className="inst-asg-card-title">
                      {a.title}
                    </Link>
                    <p className="inst-asg-card-desc">
                      {a.description || 'No overview description provided.'}
                    </p>
                  </div>

                  <div className="inst-asg-card-meta">
                    <div className="inst-asg-meta-row">
                      <span>
                        Max Marks: <strong>{a.maxMarks}</strong>
                      </span>
                      <span className={isPastDue ? 'inst-asg-due-past' : ''}>
                        <Calendar size={13} />
                        {formatDateTime(a.dueDate)}
                      </span>
                    </div>
                    <div className="inst-asg-meta-stats">
                      <Badge variant="neutral">
                        {a.submissionCount} submission{a.submissionCount !== 1 ? 's' : ''}
                      </Badge>
                      {a.pendingCount > 0 && (
                        <Badge variant="warning">{a.pendingCount} pending review</Badge>
                      )}
                      {isPastDue && a.status === 'PUBLISHED' && (
                        <Badge variant="error">Past Due</Badge>
                      )}
                    </div>
                  </div>

                  <div className="inst-asg-card-footer">
                    <div className="inst-asg-card-links">
                      <Button as={Link} to={`/instructor/assignments/${a.id}/submissions`} variant="secondary" size="sm">
                        Submissions
                      </Button>
                      <Button as={Link} to={`/instructor/assignments/${a.id}`} variant="ghost" size="sm">
                        <Eye size={14} />
                        Details
                      </Button>
                    </div>

                    <div className="inst-asg-card-actions">
                      <Tooltip content="Edit assignment" placement="bottom">
                        <IconButton aria-label="Edit assignment" onClick={() => setEditingAssignment(a)}>
                          <Edit3 size={15} />
                        </IconButton>
                      </Tooltip>

                      {isArchived ? (
                        <Tooltip content="Restore to Draft" placement="bottom">
                          <IconButton
                            aria-label="Restore assignment to draft"
                            onClick={() =>
                              setConfirmState({
                                type: 'publish',
                                assignment: a,
                                nextPublished: false,
                                title: 'Restore Assignment to Draft',
                                message: `Restore "${a.title}" from Archived back to Draft?`,
                                details: 'You can review instructions and due dates before publishing again.',
                                confirmLabel: 'Restore to Draft',
                                variant: 'primary',
                              })
                            }
                          >
                            <RotateCcw size={15} />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip content={a.isPublished ? 'Move to Draft' : 'Publish Assignment'} placement="bottom">
                          <IconButton
                            aria-label={a.isPublished ? 'Unpublish assignment' : 'Publish assignment'}
                            onClick={() =>
                              setConfirmState({
                                type: 'publish',
                                assignment: a,
                                nextPublished: !a.isPublished,
                                title: a.isPublished ? 'Move Assignment to Draft' : 'Publish Assignment',
                                message: a.isPublished
                                  ? `Move "${a.title}" back to Draft?`
                                  : `Publish "${a.title}" to enrolled learners?`,
                                details: a.isPublished
                                  ? 'Existing learner submissions stay preserved, and you can re-publish anytime.'
                                  : 'Learners in this course will see the instructions, marks, and due date.',
                                confirmLabel: a.isPublished ? 'Move to Draft' : 'Publish',
                                variant: 'primary',
                              })
                            }
                          >
                            <Globe size={15} />
                          </IconButton>
                        </Tooltip>
                      )}

                      <Tooltip
                        content={a.submissionCount > 0 ? 'Archive Assignment' : 'Delete Assignment'}
                        placement="bottom"
                      >
                        <IconButton
                          aria-label={a.submissionCount > 0 ? 'Archive assignment' : 'Delete assignment'}
                          className="danger"
                          onClick={() =>
                            setConfirmState({
                              type: 'remove',
                              assignment: a,
                              title: a.submissionCount > 0 ? 'Archive Assignment' : 'Delete Assignment',
                              message:
                                a.submissionCount > 0
                                  ? `Archive "${a.title}"?`
                                  : `Delete "${a.title}" permanently?`,
                              details:
                                a.submissionCount > 0
                                  ? `This assignment has ${a.submissionCount} learner submission(s), so it will be archived safely instead of permanently deleted.`
                                  : 'No submissions exist yet. This action cannot be undone.',
                              confirmLabel: a.submissionCount > 0 ? 'Archive' : 'Delete',
                              variant: 'destructive',
                            })
                          }
                        >
                          {a.submissionCount > 0 ? <Archive size={15} /> : <Trash2 size={15} />}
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
                Showing page {paginated.safePage} of {paginated.totalPages} ({assignments.length}{' '}
                assignment{assignments.length !== 1 ? 's' : ''})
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

      {showCreateModal && (
        <AssignmentFormModal
          courses={courses}
          onClose={() => setShowCreateModal(false)}
          onSave={handleSave}
        />
      )}

      {editingAssignment && (
        <AssignmentFormModal
          courses={courses}
          initialData={editingAssignment}
          onClose={() => setEditingAssignment(null)}
          onSave={handleSave}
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
