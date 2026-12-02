import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Info, RefreshCw, User } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AttendanceStatusBadge } from '../components/teaching/AttendanceStatusBadge';
import { ATTENDANCE_RULE_NOTE, formatDateTime } from '../components/teaching/attendanceUtils';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  FormAlert,
} from '../components/shared/ui';

export function LearnerAttendanceDetails() {
  const { learnerId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLearnerAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getLearnerAttendance(learnerId);
      if (!res.success || !res.data) {
        setError(res.message || 'Learner attendance records not found or access denied.');
        setLoading(false);
        return;
      }
      setData(res.data);
    } catch {
      setError('Unable to load learner attendance details right now.');
    } finally {
      setLoading(false);
    }
  }, [learnerId]);

  useEffect(() => {
    loadLearnerAttendance();
  }, [loadLearnerAttendance]);

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '260px' }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="inst-page">
        <Link to="/instructor/attendance/history" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Attendance History
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Learner attendance records not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadLearnerAttendance}>
              <RefreshCw size={14} /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { learner, summary, records = [] } = data;

  return (
    <div className="inst-page">
      <div className="inst-asg-sub-nav">
        <Link to="/instructor/attendance/history" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Attendance History
        </Link>
        <Link to={`/instructor/learners/${learner.id}`} className="inst-back-link">
          Learner Profile
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">
            {learner.firstName} {learner.lastName} — Attendance
          </h1>
          <p className="inst-asg-subheading">
            <span className="inst-asg-inline-date">
              <User size={14} />
              {learner.email}
            </span>
          </p>
        </div>
      </div>

      <div className="inst-quiz-kpi-grid">
        <Card compact>
          <span className="inst-asg-kpi-label">Eligible Sessions</span>
          <div className="inst-asg-kpi-value">{summary.eligibleSessions ?? summary.totalSessions}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Marked Sessions</span>
          <div className="inst-asg-kpi-value">{summary.totalSessions}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Present</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-success)' }}>
            {summary.presentCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Absent</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-error)' }}>
            {summary.absentCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Late</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-warning)' }}>
            {summary.lateCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Excused</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-info)' }}>
            {summary.excusedCount}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Attendance %</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-primary)' }}>
            {summary.attendancePercentage !== null && summary.attendancePercentage !== undefined
              ? `${summary.attendancePercentage}%`
              : '—'}
          </div>
        </Card>
      </div>

      <FormAlert variant="info">
        <span className="inst-asg-inline-date">
          <Info size={14} style={{ flexShrink: 0 }} />
          <span>{ATTENDANCE_RULE_NOTE}</span>
        </span>
      </FormAlert>

      <Card>
        <CardHeader>
          <CardTitle>Session Attendance History ({records.length})</CardTitle>
          <CardDescription>
            Non-cancelled sessions recorded for {learner.firstName} {learner.lastName}
          </CardDescription>
        </CardHeader>

        {records.length === 0 ? (
          <p className="inst-text-muted">No attendance records recorded yet.</p>
        ) : (
          <div className="inst-cls-compact-list">
            {records.map((r) => (
              <div key={r.id} className="inst-cls-compact-item">
                <div>
                  <Link to={`/instructor/classes/${r.classSessionId}`} className="inst-asg-table-link">
                    {r.classTitle}
                  </Link>
                  <div className="inst-asg-cell-sub">
                    {r.courseTitle} ·{' '}
                    <Calendar size={11} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                    {formatDateTime(r.startTime)}
                    {r.remarks ? ` · Note: ${r.remarks}` : ''}
                  </div>
                  <div className="inst-asg-cell-sub">
                    Recorded {r.markedByName ? `by ${r.markedByName} ` : ''}on{' '}
                    {formatDateTime(r.updatedAt || r.markedAt)}
                  </div>
                </div>
                <AttendanceStatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
