import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  MapPin,
  RefreshCw,
  User,
  UserCheck,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { ClassFormModal } from '../components/teaching/ClassFormModal';
import { ClassStatusBadge } from '../components/teaching/ClassStatusBadge';
import {
  formatDateTime,
  formatDurationMinutes,
  isSafeHttpsUrl,
} from '../components/teaching/scheduleUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  IconButton,
} from '../components/shared/ui';

export function ClassDetails() {
  const { classId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getClassById(classId);
      if (!res.success || !res.data?.classSession) {
        setError(res.message || 'Class session not found or access denied.');
        setLoading(false);
        return;
      }
      setData(res.data);
    } catch {
      setError('Unable to load class details right now.');
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleSaveEdit = async (payload) => {
    const res = await instructorApi.updateClass(classId, payload);
    if (res.success) {
      const conflicts = res.data?.conflicts || [];
      setBanner({
        variant: conflicts.length > 0 ? 'warning' : 'success',
        message:
          conflicts.length > 0
            ? `Schedule updated, with overlap against "${conflicts[0].title}" (${formatDateTime(
                conflicts[0].startTime
              )}).`
            : rescheduleMode
            ? 'Class session rescheduled cleanly.'
            : 'Class details updated cleanly.',
      });
      await loadDetails();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      const res =
        confirmState.type === 'complete'
          ? await instructorApi.completeClass(classId)
          : await instructorApi.cancelClass(classId);

      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to update class status.' });
      } else {
        setBanner({
          variant: 'success',
          message:
            confirmState.type === 'complete'
              ? 'Class marked as Completed.'
              : 'Class session cancelled.',
        });
        await loadDetails();
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '320px' }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="inst-page">
        <Link to="/instructor/schedule" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Schedule
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Class session not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadDetails}>
              <RefreshCw size={14} /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { classSession, enrolledLearners = [], attendanceSummary } = data;
  const isScheduled = classSession.status === 'SCHEDULED';
  const isCancelled = classSession.status === 'CANCELLED';
  const safeMeetingUrl = classSession.meetingUrl && isSafeHttpsUrl(classSession.meetingUrl);

  return (
    <div className="inst-page">
      <div>
        <Link to="/instructor/schedule" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Schedule
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <div className="inst-asg-detail-meta-row">
            <span className="inst-asg-course-pill">{classSession.courseTitle}</span>
            <ClassStatusBadge status={classSession.status} />
            <Badge variant="neutral">
              {classSession.classType === 'ONLINE' ? <Video size={12} /> : <MapPin size={12} />}
              {classSession.classType}
            </Badge>
          </div>
          <h1 className="inst-asg-heading">{classSession.title}</h1>
          <p className="inst-asg-subheading">
            {classSession.instructorName && (
              <span className="inst-asg-inline-date">
                <User size={14} />
                {classSession.instructorName}
              </span>
            )}{' '}
            ·{' '}
            <span className="inst-asg-inline-date">
              <Calendar size={14} />
              {formatDateTime(classSession.startTime)} – {formatDateTime(classSession.endTime)}
            </span>{' '}
            ·{' '}
            <span className="inst-asg-inline-date">
              <Clock size={14} />
              {formatDurationMinutes(classSession.durationMinutes)}
            </span>
          </p>
        </div>

        <div className="inst-page-header-actions">
          {!isCancelled && (
            <Button as={Link} to={`/instructor/attendance?classId=${classSession.id}`} variant="primary">
              <UserCheck size={15} />
              {attendanceSummary.markedCount > 0 ? 'Update Attendance' : 'Mark Attendance'}
            </Button>
          )}

          {isScheduled && (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setRescheduleMode(false);
                  setEditOpen(true);
                }}
              >
                <Edit3 size={15} />
                Edit
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setRescheduleMode(true);
                  setEditOpen(true);
                }}
              >
                <Calendar size={15} />
                Reschedule
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  setConfirmState({
                    type: 'complete',
                    title: 'Mark Class Completed',
                    message: `Mark "${classSession.title}" as Completed?`,
                    details: 'This confirms the teaching session took place and preserves attendance history.',
                    confirmLabel: 'Mark Completed',
                    variant: 'primary',
                  })
                }
              >
                <CheckCircle2 size={15} />
                Mark Completed
              </Button>
              <Button
                variant="destructive"
                onClick={() =>
                  setConfirmState({
                    type: 'cancel',
                    title: 'Cancel Class Session',
                    message: `Cancel "${classSession.title}"?`,
                    details: 'Cancelled sessions cannot be edited or have new attendance marked.',
                    confirmLabel: 'Cancel Class',
                    variant: 'destructive',
                  })
                }
              >
                <XCircle size={15} />
                Cancel Class
              </Button>
            </>
          )}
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

      {isCancelled && (
        <FormAlert variant="error">
          This class session has been cancelled and is excluded from completed session counts and attendance marking.
        </FormAlert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Session Details & Instructions</CardTitle>
          <CardDescription>
            Created {formatDateTime(classSession.createdAt)} · Updated {formatDateTime(classSession.updatedAt)}
          </CardDescription>
        </CardHeader>

        <div className="inst-asg-detail-sections">
          <div className="inst-asg-detail-section">
            <h4>Description</h4>
            <p className="inst-asg-prose">
              {classSession.description || 'No description provided for this session.'}
            </p>
          </div>

          <div className="inst-asg-detail-section">
            <h4>Session Instructions</h4>
            <div className="inst-asg-instructions-box">
              {classSession.instructions || 'No special joining or preparation instructions provided.'}
            </div>
          </div>

          <div className="inst-asg-detail-stats">
            {classSession.location && (
              <div>
                <span className="inst-asg-kpi-label">Location / Room</span>
                <div className="inst-asg-detail-date">
                  <MapPin size={14} />
                  {classSession.location}
                </div>
              </div>
            )}

            {classSession.meetingUrl && (
              <div>
                <span className="inst-asg-kpi-label">Meeting Link</span>
                <div style={{ marginTop: '0.35rem' }}>
                  {safeMeetingUrl ? (
                    <a
                      href={classSession.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inst-asg-attachment-link"
                    >
                      <Video size={14} />
                      <span>Join Online Session</span>
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <FormAlert variant="warning">
                      Meeting URL does not use https:// and cannot be opened directly.
                    </FormAlert>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Attendance Summary Strip */}
      <div className="inst-quiz-kpi-grid">
        <Card compact>
          <span className="inst-asg-kpi-label">Active Enrolled</span>
          <div className="inst-asg-kpi-value">{attendanceSummary.totalEnrolled}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Marked</span>
          <div className="inst-asg-kpi-value">{attendanceSummary.markedCount}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Present</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-success)' }}>
            {attendanceSummary.presentCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Absent</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-error)' }}>
            {attendanceSummary.absentCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Late / Excused</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-warning)' }}>
            {attendanceSummary.lateCount + attendanceSummary.excusedCount}
          </div>
        </Card>
      </div>

      {/* Enrolled Learners */}
      <Card>
        <CardHeader>
          <CardTitle>Enrolled Learners ({enrolledLearners.length})</CardTitle>
          <CardDescription>Active learners in {classSession.courseTitle}</CardDescription>
        </CardHeader>

        {enrolledLearners.length === 0 ? (
          <p className="inst-text-muted">No active learners enrolled in this course yet.</p>
        ) : (
          <div className="inst-cls-compact-list">
            {enrolledLearners.map((l) => (
              <div key={l.learnerId} className="inst-cls-compact-item">
                <div>
                  <div className="inst-asg-cell-primary">
                    {l.firstName} {l.lastName}
                  </div>
                  <div className="inst-asg-cell-sub">{l.email}</div>
                </div>
                <Link to={`/instructor/attendance/learners/${l.learnerId}`} className="inst-asg-table-link">
                  Attendance History
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>

      {editOpen && (
        <ClassFormModal
          initialData={classSession}
          rescheduleMode={rescheduleMode}
          onClose={() => setEditOpen(false)}
          onSave={handleSaveEdit}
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
