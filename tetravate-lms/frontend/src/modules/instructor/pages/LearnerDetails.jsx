import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Building2,
  Calendar,
  BookOpen,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Info,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

const STATUS_BADGE = {
  COMPLETED: { label: 'Completed', className: 'inst-badge inst-badge-success' },
  IN_PROGRESS: { label: 'In Progress', className: 'inst-badge inst-badge-info' },
  NOT_STARTED: { label: 'Not Started', className: 'inst-badge inst-badge-warning' },
};

export function LearnerDetails() {
  const { learnerId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getLearnerProfile(learnerId);
    if (res.success && res.data?.learner) {
      setData(res.data);
    } else {
      setError(res.message || 'Learner not found or access denied');
    }
    setLoading(false);
  }, [learnerId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />;
  }

  if (error || !data) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
          Unable to Load Learner Profile
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
          <Link to="/instructor/learners" className="inst-btn-secondary">
            <ArrowLeft size={14} /> Back to My Learners
          </Link>
          <button type="button" className="inst-btn-primary" onClick={loadProfile}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const { learner, enrollments } = data;
  const initials = `${learner.firstName?.[0] || ''}${learner.lastName?.[0] || ''}`.toUpperCase() || 'L';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <Link to="/instructor/learners" className="inst-btn-secondary">
          <ArrowLeft size={15} /> Back to My Learners
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="inst-card" style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', flexWrap: 'wrap' }}>
        <div className="inst-avatar" style={{ width: '56px', height: '56px', fontSize: '18px' }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700 }}>
              {learner.firstName} {learner.lastName}
            </h2>
            <span className="inst-mono-id">{learner.id}</span>
          </div>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginTop: '0.45rem', fontSize: '13px', color: 'var(--color-text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Mail size={14} /> {learner.email}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Building2 size={14} /> {learner.organizationName}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Calendar size={14} /> Joined {new Date(learner.joinedAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* Enrolled Courses Taught by This Instructor */}
      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <BookOpen size={17} style={{ color: 'var(--color-primary)' }} />
          <h3 className="inst-card-title">Enrolled Courses (Your Classes)</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {enrollments.map((enr) => {
            const badge = STATUS_BADGE[enr.completionStatus] || STATUS_BADGE.NOT_STARTED;
            return (
              <div
                key={enr.enrollmentId}
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--color-bg-subtle)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <Link
                    to={`/instructor/courses/${enr.courseId}`}
                    style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none', fontSize: '14.5px' }}
                  >
                    {enr.courseTitle}
                  </Link>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                    {enr.courseCategory || 'General'} · Enrolled {new Date(enr.enrolledAt).toLocaleDateString()}
                  </div>
                  {enr.isAtRisk && (
                    <div style={{ marginTop: '0.35rem' }}>
                      <span className="inst-badge inst-badge-warning">
                        <AlertTriangle size={12} /> {enr.riskReason}
                      </span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '120px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '0.2rem' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Progress</span>
                      <span className="inst-mono-id">{enr.progress}%</span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '9999px', background: 'var(--color-border)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(0, enr.progress))}%`,
                          height: '100%',
                          background: enr.progress >= 100 ? 'var(--color-success)' : 'var(--color-primary)',
                        }}
                      />
                    </div>
                  </div>
                  <span className={badge.className}>{badge.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Performance & Attendance Availability Placeholders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <h4 className="inst-card-title" style={{ marginBottom: '0.4rem' }}>Assignment Performance</h4>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Unavailable — Assignment submissions and grading will be connected in Phase 5.
          </p>
        </div>
        <div className="inst-card">
          <h4 className="inst-card-title" style={{ marginBottom: '0.4rem' }}>Assessment Performance</h4>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Unavailable — Quizzes and assessment attempts will be connected in Phase 6.
          </p>
        </div>
        <div className="inst-card">
          <h4 className="inst-card-title" style={{ marginBottom: '0.4rem' }}>Attendance Summary</h4>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Unavailable — Class attendance records will be connected in Phase 7.
          </p>
        </div>
      </div>

      <div className="inst-card" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', background: 'var(--color-bg-subtle)' }}>
        <Info size={16} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
        <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
          Detailed lesson-by-lesson completion tracking requires future Learner module activity tables.
        </span>
      </div>
    </div>
  );
}
