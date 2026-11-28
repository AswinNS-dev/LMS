import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

const controlStyle = {
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function AttendanceHistory() {
  const [records, setRecords] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getAttendanceHistory({ courseId, status, search, startDate, endDate });
    if (res.success && res.data) {
      setRecords(res.data.records || []);
      setCourses(res.data.courses || []);
    }
    setLoading(false);
  }, [courseId, status, search, startDate, endDate]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <Link to="/instructor/attendance" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Attendance</Link>
      </div>

      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search learner..." style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }} />
        </div>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={controlStyle}>
          <option value="ALL">All Statuses</option>
          <option value="PRESENT">PRESENT</option>
          <option value="ABSENT">ABSENT</option>
          <option value="LATE">LATE</option>
          <option value="EXCUSED">EXCUSED</option>
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={controlStyle} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={controlStyle} />
      </div>

      {loading ? (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      ) : records.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
          No attendance records match your filters.
        </div>
      ) : (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Class / Course</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Date</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{r.firstName} {r.lastName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{r.email}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{r.classTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{r.courseTitle}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', fontSize: '12.5px', color: 'var(--color-text-muted)' }}>{new Date(r.startTime).toLocaleDateString()}</td>
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-badge inst-badge-info">{r.status}</span></td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/attendance/learners/${r.learnerId}`} className="inst-btn-secondary" style={{ padding: '0.3rem 0.65rem', fontSize: '12px' }}>
                      Details <ArrowRight size={12} />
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
