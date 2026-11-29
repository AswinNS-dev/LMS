import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Users,
  Calendar,
  AlertCircle,
  RefreshCw,
  FolderKanban,
  ArrowRight,
  X,
} from 'lucide-react';
import { useInstructorCourses } from '../hooks/useInstructorCourses';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Published', className: 'inst-badge inst-badge-success' },
  DRAFT: { label: 'Draft', className: 'inst-badge inst-badge-warning' },
  ARCHIVED: { label: 'Archived', className: 'inst-badge inst-badge-error' },
};

export function MyCourses() {
  const {
    courses,
    summary,
    loading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    category,
    setCategory,
    clearFilters,
    refetch,
  } = useInstructorCourses();

  const hasFilters = Boolean(search.trim()) || status !== 'ALL' || category !== 'ALL';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Assigned</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.25rem' }}>
            {summary.total}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Published</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>
            {summary.published}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Draft</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>
            {summary.draft}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Archived</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            {summary.archived}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses by title..."
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem 0.55rem 2.25rem',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-subtle)',
              color: 'var(--color-text-primary)',
              fontSize: '13.5px',
            }}
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          style={{
            padding: '0.55rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-subtle)',
            color: 'var(--color-text-primary)',
            fontSize: '13.5px',
          }}
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          style={{
            padding: '0.55rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-subtle)',
            color: 'var(--color-text-primary)',
            fontSize: '13.5px',
          }}
        >
          <option value="ALL">All Categories</option>
          {(summary.categories || []).map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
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
            Unable to Load Assigned Courses
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={refetch}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {!error && loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="inst-card" style={{ height: '190px', opacity: 0.65 }} />
          ))}
        </div>
      )}

      {/* Empty / No-Results State */}
      {!error && !loading && courses.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <BookOpen size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasFilters ? 'No courses match your filters' : 'No courses assigned yet'}
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            {hasFilters
              ? 'Try adjusting your search term, status, or category filter.'
              : 'Courses assigned to your instructor account will appear here.'}
          </p>
          {hasFilters && (
            <button type="button" className="inst-btn-secondary" onClick={clearFilters}>
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Course Cards */}
      {!error && !loading && courses.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
          {courses.map((course) => {
            const badge = STATUS_BADGE[course.status] || STATUS_BADGE.DRAFT;
            return (
              <div
                key={course.id}
                className="inst-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                    <span className="inst-badge inst-badge-info">{course.category || 'General'}</span>
                    <span className={badge.className}>{badge.label}</span>
                  </div>

                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.4rem' }}>
                    {course.title}
                  </h3>
                  <p style={{ fontSize: '13.5px', color: 'var(--color-text-body)', lineHeight: 1.5 }}>
                    {course.description || 'No course description provided.'}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      color: 'var(--color-text-muted)',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid var(--color-border)',
                      marginBottom: '0.85rem',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Users size={13} /> {course.enrolledCount} learner{course.enrolledCount !== 1 ? 's' : ''}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Calendar size={13} /> {new Date(course.updatedAt || course.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link
                      to={`/instructor/courses/${course.id}`}
                      className="inst-btn-primary"
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      View Course <ArrowRight size={14} />
                    </Link>
                    <Link
                      to={`/instructor/courses/${course.id}/content`}
                      className="inst-btn-secondary"
                      title="Manage Course Content"
                    >
                      <FolderKanban size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
