import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function LearnerAttendanceDetails() {
  const { learnerId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    instructorApi.getLearnerAttendance(learnerId).then((res) => {
      if (res.success && res.data) setData(res.data);
      setLoading(false);
    });
  }, [learnerId]);

  if (loading) return <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />;
  if (!data) return <div className="inst-card">Learner attendance records not found.</div>;

  const { learner, summary, records } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <Link to="/instructor/attendance/history" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to History</Link>
      </div>

      <div className="inst-card">
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700 }}>
          {learner.firstName} {learner.lastName} — Attendance Summary
        </h2>
        <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>{learner.email}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
        <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Sessions</div><div style={{ fontSize: '22px', fontWeight: 700 }}>{summary.totalSessions}</div></div>
        <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Present</div><div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-success)' }}>{summary.presentCount}</div></div>
        <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Absent</div><div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-error)' }}>{summary.absentCount}</div></div>
        <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Late / Excused</div><div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-warning)' }}>{summary.lateCount + summary.excusedCount}</div></div>
        <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Attendance %</div><div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-primary)' }}>{summary.attendancePercentage !== null ? `${summary.attendancePercentage}%` : '—'}</div></div>
      </div>

      <div className="inst-card">
        <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>Session History</h3>
        {records.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No attendance records yet.</p>
        ) : (
          records.map((r) => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--color-border)', fontSize: '13.5px' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{r.classTitle} ({r.courseTitle})</div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{new Date(r.startTime).toLocaleString()} {r.remarks ? `· ${r.remarks}` : ''}</div>
              </div>
              <span className="inst-badge inst-badge-info">{r.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
