import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import { useInstructorLearners } from '../hooks/useInstructorLearners';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  FormAlert,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TableActions,
} from '../components/shared/ui';

const STATUS_BADGE = {
  COMPLETED: { label: 'Completed', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'info' },
  NOT_STARTED: { label: 'Not Started', variant: 'warning' },
};

function LearnerAvatar({ firstName, lastName, avatarUrl }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'L';

  return (
    <span className="inst-avatar" style={{ overflow: 'hidden' }} aria-hidden="true">
      {avatarUrl && !imgErr ? (
        <img src={avatarUrl} alt="" onError={() => setImgErr(true)} />
      ) : (
        initials
      )}
    </span>
  );
}

export function MyLearners() {
  const {
    learners,
    paginatedLearners,
    summary,
    courses,
    loading,
    error,
    search,
    setSearch,
    courseId,
    setCourseId,
    status,
    setStatus,
    enrollmentStatus,
    setEnrollmentStatus,
    progressRange,
    setProgressRange,
    riskFilter,
    setRiskFilter,
    sort,
    setSort,
    page,
    setPage,
    totalPages,
    clearFilters,
    refetch,
  } = useInstructorLearners();

  const hasFilters =
    Boolean(search.trim()) ||
    courseId !== 'ALL' ||
    status !== 'ALL' ||
    enrollmentStatus !== 'ACTIVE' ||
    progressRange !== 'ALL' ||
    riskFilter !== 'ALL' ||
    sort !== 'date_desc';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Overview Summary Strip */}
      <div className="inst-learner-summary-grid">
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Active Learners
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.25rem' }}>
            {summary.uniqueLearners}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Active Enrollments
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
            {summary.totalEnrollments}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Completed Courses
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>
            {summary.completedEnrollments}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Requiring Attention
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>
            {summary.atRiskLearners}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Avg. Progress
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-info)', marginTop: '0.25rem' }}>
            {summary.averageProgress !== null && summary.averageProgress !== undefined
              ? `${summary.averageProgress}%`
              : '—'}
          </div>
        </Card>
      </div>

      {/* Explicit At-Risk Criteria Notice */}
      <FormAlert variant="info">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <Info size={14} style={{ flexShrink: 0 }} aria-hidden="true" />
          <strong>At-Risk Criteria:</strong>
          <span>
            Flagged when course progress is below 25%, or when existing performance records show assignment/quiz average &lt; 50%, 2+ overdue unsubmitted assignments, or attendance &lt; 60%. Unavailable data sources are never penalized.
          </span>
        </span>
      </FormAlert>

      {/* Search & Filters */}
      <Card>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={16} className="inst-search-icon" aria-hidden="true" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search learner name or email..."
              aria-label="Search learner name or email"
              className="inst-search-input"
            />
          </div>

          <Select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            aria-label="Filter by course"
            style={{ width: 'auto', minWidth: '170px' }}
          >
            <option value="ALL">All Assigned Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </Select>

          <Select
            value={enrollmentStatus}
            onChange={(e) => setEnrollmentStatus(e.target.value)}
            aria-label="Filter by enrollment status"
            style={{ width: 'auto', minWidth: '150px' }}
          >
            <option value="ACTIVE">Active Enrollments</option>
            <option value="REMOVED">Removed Enrollments</option>
            <option value="ALL">All Enrollments</option>
          </Select>

          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by completion status"
            style={{ width: 'auto', minWidth: '155px' }}
          >
            <option value="ALL">All Progress Statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="NOT_STARTED">Not Started</option>
          </Select>

          <Select
            value={progressRange}
            onChange={(e) => setProgressRange(e.target.value)}
            aria-label="Filter by progress percentage"
            style={{ width: 'auto', minWidth: '145px' }}
          >
            <option value="ALL">All Progress %</option>
            <option value="BELOW_25">&lt; 25% Progress</option>
            <option value="25_TO_74">25% – 74%</option>
            <option value="75_TO_99">75% – 99%</option>
            <option value="100">100% Completed</option>
          </Select>

          <Select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            aria-label="Filter by risk status"
            style={{ width: 'auto', minWidth: '135px' }}
          >
            <option value="ALL">All Risk Levels</option>
            <option value="AT_RISK">At-Risk Only</option>
            <option value="ON_TRACK">On Track Only</option>
          </Select>

          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort learners"
            style={{ width: 'auto', minWidth: '165px' }}
          >
            <option value="date_desc">Newest Enrolled</option>
            <option value="date_asc">Oldest Enrolled</option>
            <option value="name_asc">Name (A–Z)</option>
            <option value="name_desc">Name (Z–A)</option>
            <option value="progress_desc">Progress (High–Low)</option>
            <option value="progress_asc">Progress (Low–High)</option>
            <option value="activity_desc">Most Recent Activity</option>
          </Select>

          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              <X size={14} /> Clear
            </Button>
          )}
        </div>
      </Card>

      {/* Error State */}
      {error && (
        <Card style={{ textAlign: 'center', padding: '2rem', borderColor: 'var(--color-error-soft)' }}>
          <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            Unable to Load Learners
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <Button variant="primary" onClick={refetch}>
            <RefreshCw size={14} /> Retry
          </Button>
        </Card>
      )}

      {/* Loading Skeletons */}
      {!error && loading && (
        <Card aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '0.75rem 0', borderBottom: i < 4 ? '1px solid var(--color-border)' : 'none' }}>
              <div className="inst-skeleton" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
              <div style={{ flex: 1 }}>
                <div className="inst-skeleton" style={{ height: '14px', width: '38%', marginBottom: '0.35rem' }} />
                <div className="inst-skeleton" style={{ height: '12px', width: '25%' }} />
              </div>
              <div className="inst-skeleton" style={{ height: '14px', width: '120px' }} />
            </div>
          ))}
        </Card>
      )}

      {/* Empty / No Results */}
      {!error && !loading && learners.length === 0 && (
        <Card style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <Users size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasFilters ? 'No learners match your filters' : 'No enrolled learners yet'}
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            {hasFilters
              ? 'Try adjusting your search term, course, enrollment status, or risk filters.'
              : 'Active learners enrolled in your assigned courses will appear here.'}
          </p>
          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              Reset Filters
            </Button>
          )}
        </Card>
      )}

      {/* Learners Table */}
      {!error && !loading && paginatedLearners.length > 0 && (
        <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Learner</TableHeaderCell>
                  <TableHeaderCell>Course & Status</TableHeaderCell>
                  <TableHeaderCell>Progress</TableHeaderCell>
                  <TableHeaderCell>Assignments</TableHeaderCell>
                  <TableHeaderCell>Last Activity</TableHeaderCell>
                  <TableHeaderCell>Status / Risk</TableHeaderCell>
                  <TableHeaderCell align="right">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedLearners.map((row) => {
                  const badge = STATUS_BADGE[row.completionStatus] || STATUS_BADGE.NOT_STARTED;
                  const pct = Math.min(100, Math.max(0, row.progress));
                  return (
                    <TableRow key={row.enrollmentId}>
                      <TableCell>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: '185px' }}>
                          <LearnerAvatar
                            firstName={row.firstName}
                            lastName={row.lastName}
                            avatarUrl={row.avatarUrl}
                          />
                          <div style={{ minWidth: 0 }}>
                            <Link
                              to={`/instructor/learners/${row.learnerId}`}
                              style={{ fontWeight: 600, color: 'var(--color-text-primary)', textDecoration: 'none' }}
                            >
                              {row.firstName} {row.lastName}
                            </Link>
                            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', wordBreak: 'break-word' }}>
                              {row.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div style={{ minWidth: '165px' }}>
                          <Link
                            to={`/instructor/courses/${row.courseId}`}
                            style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}
                          >
                            {row.courseTitle}
                          </Link>
                          <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span>Enrolled {new Date(row.enrolledAt).toLocaleDateString()}</span>
                            {row.enrollmentStatus !== 'ACTIVE' && (
                              <Badge variant="error">{row.enrollmentStatus}</Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell style={{ minWidth: '145px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div className="inst-progress-track">
                            <div
                              className="inst-progress-fill"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: pct >= 100 ? 'var(--color-success)' : 'var(--color-primary)',
                              }}
                            />
                          </div>
                          <span className="inst-mono-id">{row.progress}%</span>
                        </div>
                      </TableCell>

                      <TableCell style={{ whiteSpace: 'nowrap' }}>
                        {row.averageAssignmentPct !== null ? (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                              {Math.round(row.averageAssignmentPct)}% avg
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                              {row.submittedAssignments}/{row.totalAssignments} submitted
                            </div>
                          </div>
                        ) : row.totalAssignments > 0 ? (
                          <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                            {row.submittedAssignments}/{row.totalAssignments} submitted
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>—</span>
                        )}
                      </TableCell>

                      <TableCell style={{ whiteSpace: 'nowrap', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                        {row.lastActivityAt
                          ? new Date(row.lastActivityAt).toLocaleDateString()
                          : 'No activity recorded'}
                      </TableCell>

                      <TableCell>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', alignItems: 'flex-start' }}>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          {row.isAtRisk && (
                            <span title={row.riskReason || ''}>
                              <Badge variant="warning">
                                <AlertTriangle size={11} aria-hidden="true" /> At-Risk
                              </Badge>
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell align="right">
                        <TableActions>
                          <Button
                            as={Link}
                            to={`/instructor/attendance/learners/${row.learnerId}`}
                            variant="ghost"
                            size="sm"
                            title="View attendance history"
                            aria-label={`View attendance for ${row.firstName} ${row.lastName}`}
                          >
                            <UserCheck size={14} />
                          </Button>
                          <Button
                            as={Link}
                            to={`/instructor/learners/${row.learnerId}`}
                            variant="secondary"
                            size="sm"
                          >
                            Details <ArrowRight size={13} />
                          </Button>
                        </TableActions>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                Showing page {page} of {totalPages} ({learners.length} enrollment{learners.length !== 1 ? 's' : ''})
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
