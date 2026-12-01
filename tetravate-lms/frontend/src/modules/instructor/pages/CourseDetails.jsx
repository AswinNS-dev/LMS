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
  Edit2,
  Eye,
  EyeOff,
  Archive,
  BookOpen,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { Card, Badge, Button, FormAlert, ConfirmDialog } from '../components/shared/ui';
import { CourseFormModal } from '../components/courses/CourseFormModal';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
};

export function CourseDetails() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [statusDialog, setStatusDialog] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [imgError, setImgError] = useState(false);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getCourseById(courseId);
    if (res.success && res.data?.course) {
      setCourse(res.data.course);
      setImgError(false);
    } else {
      setError(res.message || 'Course not found or access denied');
    }
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleConfirmStatus = async () => {
    if (!statusDialog || !course) return;
    setStatusLoading(true);
    setFeedback(null);
    const res = await instructorApi.updateCourseStatus(course.id, statusDialog.nextStatus);
    setStatusLoading(false);
    if (!res.success || !res.data?.course) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update course status.' });
    } else {
      setCourse(res.data.course);
      setFeedback({
        variant: 'success',
        text: `Course status changed to ${STATUS_BADGE[statusDialog.nextStatus]?.label || statusDialog.nextStatus}.`,
      });
    }
    setStatusDialog(null);
  };

  if (loading) {
    return (
      <Card aria-hidden="true">
        <div className="inst-skeleton" style={{ height: '24px', width: '42%', marginBottom: '0.85rem' }} />
        <div className="inst-skeleton" style={{ height: '16px', width: '80%', marginBottom: '0.5rem' }} />
        <div className="inst-skeleton" style={{ height: '16px', width: '65%' }} />
      </Card>
    );
  }

  if (error || !course) {
    return (
      <Card style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
          Unable to Load Course Details
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          {error}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button as={Link} to="/instructor/courses" variant="secondary">
            <ArrowLeft size={14} /> Back to My Courses
          </Button>
          <Button variant="primary" onClick={loadCourse}>
            <RefreshCw size={14} /> Retry
          </Button>
        </div>
      </Card>
    );
  }

  const badge = STATUS_BADGE[course.status] || STATUS_BADGE.DRAFT;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Button as={Link} to="/instructor/courses" variant="secondary">
          <ArrowLeft size={15} /> Back to My Courses
        </Button>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Edit2 size={14} /> Edit Details
          </Button>

          {course.status !== 'PUBLISHED' ? (
            <Button
              variant="outline"
              onClick={() =>
                setStatusDialog({
                  nextStatus: 'PUBLISHED',
                  title: 'Publish Course',
                  message: `Publish "${course.title}"?`,
                  details: 'Published courses become visible to eligible learners in your organization.',
                  confirmLabel: 'Publish Course',
                  variant: 'primary',
                })
              }
            >
              <Eye size={14} /> Publish
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() =>
                setStatusDialog({
                  nextStatus: 'DRAFT',
                  title: 'Return Course to Draft',
                  message: `Move "${course.title}" back to Draft?`,
                  details: 'Returning this course to Draft removes it from active learner catalog discovery.',
                  confirmLabel: 'Move to Draft',
                  variant: 'secondary',
                })
              }
            >
              <EyeOff size={14} /> Unpublish
            </Button>
          )}

          {course.status !== 'ARCHIVED' && (
            <Button
              variant="destructive-soft"
              onClick={() =>
                setStatusDialog({
                  nextStatus: 'ARCHIVED',
                  title: 'Archive Course',
                  message: `Archive "${course.title}"?`,
                  details: 'Archived courses remain visible in historical reports and enrollments.',
                  confirmLabel: 'Archive Course',
                  variant: 'destructive',
                })
              }
            >
              <Archive size={14} /> Archive
            </Button>
          )}

          <Button as={Link} to={`/instructor/courses/${course.id}/content`} variant="primary">
            <FolderKanban size={15} /> Manage Course Content
          </Button>
        </div>
      </div>

      {feedback && <FormAlert variant={feedback.variant}>{feedback.text}</FormAlert>}

      <Card style={{ overflow: 'hidden', padding: 0 }}>
        {course.thumbnailUrl && !imgError && (
          <div style={{ maxHeight: '220px', overflow: 'hidden', borderBottom: '1px solid var(--color-border)' }}>
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }}
              onError={() => setImgError(true)}
            />
          </div>
        )}

        <div style={{ padding: '1.35rem 1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            {course.category && <Badge variant="info">{course.category}</Badge>}
            {course.level && <Badge variant="neutral">{course.level}</Badge>}
            <Badge variant={badge.variant}>{badge.label}</Badge>
            {course.courseCode && <span className="inst-mono-id">{course.courseCode}</span>}
          </div>

          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '23px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.55rem' }}>
            {course.title}
          </h2>

          <p style={{ fontSize: '14px', color: 'var(--color-text-body)', lineHeight: 1.65 }}>
            {course.description || 'No description provided for this course.'}
          </p>
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Users size={14} aria-hidden="true" /> Active Learners
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.enrolledCount}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <BookOpen size={14} aria-hidden="true" /> Curriculum Modules
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.moduleCount ?? 0}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Clock size={14} aria-hidden="true" /> Duration
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.duration || 'Not specified'}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <Layers size={14} aria-hidden="true" /> Difficulty Level
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.level || 'Not specified'}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600 }}>
            <User size={14} aria-hidden="true" /> Assigned Instructor
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.35rem' }}>
            {course.instructorName}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', wordBreak: 'break-all' }}>
            {course.instructorEmail}
          </div>
        </Card>
      </div>

      <Card style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem 2rem', flexWrap: 'wrap', fontSize: '13px', color: 'var(--color-text-muted)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={14} aria-hidden="true" /> Created: {new Date(course.createdAt).toLocaleString()}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={14} aria-hidden="true" /> Last Updated: {new Date(course.updatedAt).toLocaleString()}
        </span>
        <span className="inst-mono-id">Course ID: {course.id}</span>
      </Card>

      {editOpen && (
        <CourseFormModal
          course={course}
          onClose={() => setEditOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.updateCourse(course.id, payload);
            if (res.success && res.data?.course) {
              setCourse(res.data.course);
              setImgError(false);
              setFeedback({ variant: 'success', text: 'Course details updated successfully.' });
            }
            return res;
          }}
        />
      )}

      {statusDialog && (
        <ConfirmDialog
          title={statusDialog.title}
          message={statusDialog.message}
          details={statusDialog.details}
          confirmLabel={statusDialog.confirmLabel}
          variant={statusDialog.variant}
          loading={statusLoading}
          onConfirm={handleConfirmStatus}
          onCancel={() => setStatusDialog(null)}
        />
      )}
    </div>
  );
}
