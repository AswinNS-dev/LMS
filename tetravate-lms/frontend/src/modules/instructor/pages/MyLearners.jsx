import React from 'react';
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
} from 'lucide-react';
import { useInstructorLearners } from '../hooks/useInstructorLearners';

const STATUS_BADGE = {
  COMPLETED: { label: 'Completed', className: 'inst-badge inst-badge-success' },
  IN_PROGRESS: { label: 'In Progress', className: 'inst-badge inst-badge-info' },
  NOT_STARTED: { label: 'Not Started', className: 'inst-badge inst-badge-warning' },
};

const controlStyle = {
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function MyLearners() {
  const {
    learners,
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
    sort,
    setSort,
    clearFilters,
    refetch,
  } = useInstructorLearners();

  const hasFilters = Boolean(search.trim()) || courseId !== 'ALL' || status !== 'ALL';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Unique Learners</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.25rem' }}>
            {summary.uniqueLearners}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Active Enrollments</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
            {summary.totalEnrollments}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Completed</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>
            {summary.completedEnrollments}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>At-Risk (&lt; 25% Progress)</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>
            {summary.atRiskLearners}
          </div>
        </div>
      </div>

      {/* Transparency Notice */}
      <div
        className="inst-card"
        style={{
          background: 'var(--color-primary-soft)',
          borderColor: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.8rem 1.1rem',
        }}
      >
        <Info size={17} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <span style={{ fontSize: '13px', color: 'var(--color-text-body)' }}>
          At-risk identification currently uses course enrollment progress (&lt; 25%).
          Last activity timestamps, lesson-level completion, and assignment metrics will be added in future phases.
        </span>
      </div>

      {/* Search & Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search learner name or email..."
            style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>

        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Filter by course" style={controlStyle}>
          <option value="ALL">All Assigned Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" style={controlStyle}>
          <option value="ALL">All Progress Statuses</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="NOT_STARTED">Not Started</option>
          <option value="AT_RISK">At-Risk (&lt; 25%)</option>
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort learners" style={controlStyle}>
          <option value="date_desc">Newest Enrolled</option>
          <option value="date_asc">Oldest Enrolled</option>
          <option value="name_asc">Name (A–Z)</option>
          <option value="name_desc">Name (Z–A)</option>
          <option value="progress_desc">Progress (High–Low)</option>
          <option value="progress_asc">Progress (Low–High)</option>
        </select>

        {hasFilters && (
          <button type="button" className="inst-btn-secondary" onClick={clearFilters}>
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem', borderColor: 'var(--color-error-soft)' }}>
          <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.35rem' }}>
            Unable to Load Learners
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={refetch}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {!error && loading && (
        <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />
      )}

      {/* Empty / No Results */}
      {!error && !loading && learners.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <Users size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasFilters ? 'No learners match your filters' : 'No enrolled learners yet'}
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            {hasFilters
              ? 'Try adjusting your search or filter criteria.'
              : 'Learners enrolled in your assigned courses will appear here.'}
          </p>
          {hasFilters && (
            <button type="button" className="inst-btn-secondary" onClick={clearFilters}>
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Learners Table */}
      {!error && !loading && learners.length > 0 && (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Course</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Enrolled</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Progress</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Last Activity</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {learners.map((row) => {
                const initials = `${row.firstName?.[0] || ''}${row.lastName?.[0] || ''}`.toUpperCase() || 'L';
                const badge = STATUS_BADGE[row.completionStatus] || STATUS_BADGE.NOT_STARTED;
                return (
                  <tr key={row.enrollmentId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <span className="inst-avatar" style={{ flexShrink: 0 }}>{initials}</span>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                            {row.firstName} {row.lastName}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{row.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 500, color: 'var(--color-text-primary)' }}>
                      {row.courseTitle}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: 'var(--color-text-muted)', fontSize: '12.5px' }}>
                      {new Date(row.enrolledAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', minWidth: '140px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ flex: 1, height: '6px', borderRadius: '9999px', background: 'var(--color-bg-subtle)', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(100, Math.max(0, row.progress))}%`,
                              height: '100%',
                              background: row.progress >= 100 ? 'var(--color-success)' : 'var(--color-primary)',
                            }}
                          />
                        </div>
                        <span className="inst-mono-id">{row.progress}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                        <span className={badge.className}>{badge.label}</span>
                        {row.isAtRisk && (
                          <span className="inst-badge inst-badge-warning" title={row.riskReason}>
                            <AlertTriangle size={11} /> At-Risk
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: 'var(--color-text-muted)', fontSize: '12px' }}>
                      Not tracked yet
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                      <Link
                        to={`/instructor/learners/${row.learnerId}`}
                        className="inst-btn-secondary"
                        style={{ padding: '0.35rem 0.7rem', fontSize: '12.5px' }}
                      >
                        Profile <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
