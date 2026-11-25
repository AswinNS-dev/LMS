import React from 'react';
import { User, Clock } from 'lucide-react';

export function CourseList({ courses, loading, error, onRefresh }) {
  return (
    <div style={{ marginBottom: '2.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>M05 - Course Management Module</h3>
            <span className="badge badge-info">Live Backend Data</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Fetched live via GET <code style={{ color: '#818cf8' }}>/api/v1/courses</code>
          </p>
        </div>

        <button onClick={onRefresh} disabled={loading} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
          {loading ? 'Refreshing...' : 'Reload Courses'}
        </button>
      </div>

      {loading && courses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <div className="pulse-dot" style={{ margin: '0 auto 0.75rem auto' }}></div>
          <p style={{ color: 'var(--text-secondary)' }}>Loading courses from backend API...</p>
        </div>
      ) : error ? (
        <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.4)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <p style={{ color: '#f87171' }}>Failed to load courses from API: {error}</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No courses found for your organization yet.</p>
        </div>
      ) : (
        <div className="grid-3">
          {courses.map((course) => (
            <div key={course.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>
                    {course.category || 'General'}
                  </span>
                  <span
                    className={`badge ${course.status === 'PUBLISHED' ? 'badge-success' : 'badge-warning'}`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {course.status}
                  </span>
                </div>

                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.5rem', lineHeight: 1.3 }}>
                  {course.title}
                </h4>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                  {course.description}
                </p>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.775rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <User size={13} />
                  <span>{course.instructor || 'Instructor'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Clock size={13} />
                  <span>{course.duration || 'Self-paced'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
