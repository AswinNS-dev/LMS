import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UserCheck, History, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { MarkAttendance } from './MarkAttendance';

export function Attendance() {
  const [searchParams] = useSearchParams();
  const classIdParam = searchParams.get('classId');

  const [summary, setSummary] = useState({});
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAttendanceSummary({ courseId, startDate });
    if (res.success && res.data) {
      setSummary(res.data.summary || {});
      setSessions(res.data.sessions || []);
      setCourses(res.data.courses || []);
    } else {
      setError(res.message || 'Failed to load attendance overview');
    }
    setLoading(false);
  }, [courseId, startDate]);

  useEffect(() => {
    if (!classIdParam) loadData();
  }, [classIdParam, loadData]);

  if (classIdParam) {
    return <MarkAttendance />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/instructor/attendance/mark" className="inst-btn-primary"><UserCheck size={14} /> Mark Attendance</Link>
          <Link to="/instructor/attendance/history" className="inst-btn-secondary"><History size={14} /> Attendance History</Link>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Sessions</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{summary.totalSessions || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Records</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{summary.totalRecords || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Present</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{summary.presentCount || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Absent</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-error)' }}>{summary.absentCount || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Late / Excused</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)' }}>{(summary.lateCount || 0) + (summary.excusedCount || 0)}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Attendance %</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)' }}>
            {summary.attendancePercentage !== null && summary.attendancePercentage !== undefined ? `${summary.attendancePercentage}%` : '—'}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }} />
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadData}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && sessions.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <UserCheck size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No class sessions found</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Schedule a class first to record attendance.</p>
        </div>
      )}

      {!error && !loading && sessions.length > 0 && (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Session / Course</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Date</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Marked</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>P / A / L / E</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontSize: '12px', color: 'var(--color-text-muted)' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.classSessionId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{s.classTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{s.courseTitle}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', fontSize: '12.5px', color: 'var(--color-text-muted)' }}>{new Date(s.startTime).toLocaleString()}</td>
                  <td style={{ padding: '0.85rem 1rem' }}>{s.totalMarked}</td>
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-mono-id">{s.presentCount}/{s.absentCount}/{s.lateCount}/{s.excusedCount}</span></td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/attendance?classId=${s.classSessionId}`} className="inst-btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '12.5px' }}>
                      Mark <ArrowRight size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
