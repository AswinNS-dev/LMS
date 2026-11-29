import React from 'react';
import { Link } from 'react-router-dom';
import { Users, ChevronRight, BookOpen } from 'lucide-react';

const STATUS_STYLES = {
  PUBLISHED: { label: 'Published', bg: 'var(--color-success-soft)', color: 'var(--color-success)' },
  DRAFT:     { label: 'Draft',     bg: 'var(--color-bg-subtle)',     color: 'var(--color-text-muted)' },
  ARCHIVED:  { label: 'Archived',  bg: 'var(--color-warning-soft)',  color: 'var(--color-warning)' },
};

function SkeletonRow() {
  return (
    <div style={{ padding: '0.9rem 0', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <div style={{ height: '14px', width: '55%', borderRadius: '4px', background: 'var(--color-bg-subtle)', animation: 'inst-pulse 1.5s ease-in-out infinite' }} />
        <div style={{ height: '12px', width: '35%', borderRadius: '4px', background: 'var(--color-bg-subtle)', animation: 'inst-pulse 1.5s ease-in-out infinite' }} />
      </div>
    </div>
  );
}

export function MyCoursesWidget({ courses, loading }) {
  const style = {
    card: {
      background: 'var(--color-bg-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      overflow: 'hidden',
    },
    header: {
      padding: '1rem 1.25rem',
      borderBottom: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  };

  return (
    <div style={style.card}>
      <div style={style.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BookOpen size={16} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            My Courses
          </span>
        </div>
        <Link
          to="/instructor/courses"
          style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
        >
          View all <ChevronRight size={13} />
        </Link>
      </div>

      <div style={{ padding: '0 1.25rem' }}>
        {loading ? (
          [1, 2, 3].map((i) => <SkeletonRow key={i} />)
        ) : courses?.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
            No courses assigned yet.
          </div>
        ) : (
          courses?.slice(0, 5).map((course) => {
            const st = STATUS_STYLES[course.status] || STATUS_STYLES.DRAFT;
            return (
              <div
                key={course.id}
                style={{
                  padding: '0.9rem 0',
                  borderBottom: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {course.title}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{course.category || 'General'}</span>
                    <span>·</span>
                    <Users size={11} />
                    <span>{course.enrolledCount} learner{course.enrolledCount !== 1 ? 's' : ''}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
                  <span
                    className="inst-badge"
                    style={{ background: st.bg, color: st.color, fontSize: '11px', padding: '0.15rem 0.5rem' }}
                  >
                    {st.label}
                  </span>
                  <Link
                    to={`/instructor/courses/${course.id}`}
                    style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center' }}
                    title="View course"
                  >
                    <ChevronRight size={15} />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
