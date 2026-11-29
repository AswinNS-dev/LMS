import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  Users,
  Clock,
  Layers,
  User,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Published', className: 'inst-badge inst-badge-success' },
  DRAFT: { label: 'Draft', className: 'inst-badge inst-badge-warning' },
  ARCHIVED: { label: 'Archived', className: 'inst-badge inst-badge-error' },
};

export function CourseDetails() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getCourseById(courseId);
    if (res.success && res.data?.course) {
      setCourse(res.data.course);
    } else {
      setError(res.message || 'Course not found or access denied');
    }
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  if (loading) {
    return (
      <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />
    );
  }

  if (error || !course) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
          Unable to Load Course Details
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          {error}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
          <Link to="/instructor/courses" className="inst-btn-secondary">
            <ArrowLeft size={14} /> Back to My Courses
          </Link>
          <button type="button" className="inst-btn-primary" onClick={loadCourse}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const badge = STATUS_BADGE[course.status] || STATUS_BADGE.DRAFT;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/courses" className="inst-btn-secondary">
          <ArrowLeft size={15} /> Back to My Courses
        </Link>

        <Link to={`/instructor/courses/${course.id}/content`} className="inst-btn-primary">
          <FolderKanban size={15} /> Manage Course Content
        </Link>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          {course.category && <span className="inst-badge inst-badge-info">{course.category}</span>}
          <span className={badge.className}>{badge.label}</span>
          <span className="inst-mono-id">ID: {course.id}</span>
        </div>

        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginBottom: '0.6rem' }}>
          {course.title}
        </h2>

        <p style={{ fontSize: '14px', color: 'var(--color-text-body)', lineHeight: 1.65 }}>
          {course.description || 'No description provided for this course.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Users size={14} /> Enrolled Learners
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.enrolledCount}
          </div>
        </div>

        <div className="inst-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Clock size={14} /> Duration
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.duration || 'Not specified'}
          </div>
        </div>

        <div className="inst-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Layers size={14} /> Level
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.level || 'Not specified'}
          </div>
        </div>

        <div className="inst-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <User size={14} /> Assigned Instructor
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.instructorName}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{course.instructorEmail}</div>
        </div>
      </div>

      <div className="inst-card" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', fontSize: '13px', color: 'var(--color-text-muted)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={14} /> Created: {new Date(course.createdAt).toLocaleString()}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={14} /> Last Updated: {new Date(course.updatedAt).toLocaleString()}
        </span>
      </div>
    </div>
  );
}
