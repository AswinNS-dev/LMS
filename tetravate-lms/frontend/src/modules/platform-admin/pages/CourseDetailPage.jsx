import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, User, Users, Flag, Archive } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { PLATFORM_ADMIN_PATHS } from '../constants/navigationItems';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function CourseDetailPage({ showToast }) {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    const res = await platformAdminApi.getCourseDetail(id);
    if (res.success) setDetail(res.data);
    else showToast(res.message || 'Course not found', 'error');
    setLoading(false);
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  if (loading) return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Loading course details...</div>;
  if (!detail?.course) return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Course not found.</div>;

  const { course, organization, instructor, activity = [] } = detail;

  const handleToggleFlag = async () => {
    const res = await platformAdminApi.flagCourse(course.id, {
      isFlagged: !course.isFlagged,
      flagReason: !course.isFlagged ? 'Flagged by Platform Admin for compliance review' : null,
    });
    if (res.success) {
      showToast(course.isFlagged ? 'Course flag cleared' : 'Course flagged for review', 'success');
      loadDetail();
    }
  };

  const handleArchive = async () => {
    const res = await platformAdminApi.updateCourseStatus(course.id, 'ARCHIVED');
    if (res.success) {
      showToast('Course archived', 'success');
      setArchiveOpen(false);
      loadDetail();
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to={PLATFORM_ADMIN_PATHS.COURSES} className="pa-btn pa-btn-ghost pa-btn-sm">
          <ArrowLeft size={14} /> Back to Course Oversight
        </Link>
      </div>

      <div className="pa-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pa-mono" style={{ color: 'var(--pa-primary)', fontWeight: 600 }}>{course.courseCode}</span>
              <StatusBadge value={course.status} />
              {course.isFlagged && <StatusBadge value="WARNING" customLabel="Flagged for Review" />}
            </div>
            <h1 className="pa-page-title" style={{ marginTop: 6 }}>{course.title}</h1>
            <p className="pa-page-subtitle">{course.description}</p>
          </div>
          <div className="pa-page-actions">
            <button type="button" className="pa-btn pa-btn-secondary" onClick={handleToggleFlag}>
              <Flag size={15} /> {course.isFlagged ? 'Clear Flag' : 'Flag for Review'}
            </button>
            {course.status !== 'ARCHIVED' && (
              <button type="button" className="pa-btn pa-btn-danger" onClick={() => setArchiveOpen(true)}>
                <Archive size={15} /> Archive Course
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="pa-grid-3">
        <div className="pa-card">
          <div className="pa-kpi-label">Organization</div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Building2 size={16} style={{ color: 'var(--pa-primary)' }} />
            {organization ? (
              <Link to={`/platform-admin/organizations/${organization.id}`} style={{ color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                {organization.name}
              </Link>
            ) : course.organizationName}
          </div>
        </div>

        <div className="pa-card">
          <div className="pa-kpi-label">Instructor</div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <User size={16} style={{ color: 'var(--pa-primary)' }} />
            {instructor ? (
              <Link to={`/platform-admin/users/${instructor.id}`} style={{ color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                {instructor.firstName} {instructor.lastName}
              </Link>
            ) : course.instructorName}
          </div>
        </div>

        <div className="pa-card">
          <div className="pa-kpi-label">Total Enrollments</div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, fontSize: 22, fontWeight: 700, color: 'var(--pa-text-primary)' }}>
            <Users size={18} style={{ color: 'var(--pa-success)' }} />
            {course.enrollmentCount}
          </div>
        </div>
      </div>

      {course.isFlagged && course.flagReason && (
        <div className="pa-card" style={{ marginBottom: 20, borderColor: 'var(--pa-warning)', background: 'var(--pa-warning-soft)' }}>
          <strong style={{ color: 'var(--pa-warning)' }}>Review Note:</strong> {course.flagReason}
        </div>
      )}

      <div className="pa-card">
        <h3 className="pa-section-title" style={{ marginBottom: 12 }}>Course Oversight Activity</h3>
        {activity.length === 0 ? (
          <p style={{ color: 'var(--pa-text-muted)', margin: 0 }}>No oversight events recorded for this course.</p>
        ) : (
          activity.map((a) => (
            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--pa-border)' }}>
              <span>{a.description}</span>
              <span style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{new Date(a.createdAt).toLocaleString()}</span>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={archiveOpen}
        title="Archive Course"
        message={`Archive "${course.title}"?`}
        confirmLabel="Archive"
        variant="danger"
        onConfirm={handleArchive}
        onCancel={() => setArchiveOpen(false)}
      />
    </div>
  );
}
