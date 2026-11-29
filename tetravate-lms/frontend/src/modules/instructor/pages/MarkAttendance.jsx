import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function MarkAttendance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [courseId, setCourseId] = useState(searchParams.get('courseId') || '');
  const [classId, setClassId] = useState(searchParams.get('classId') || '');
  const [roster, setRoster] = useState([]);
  const [hasExisting, setHasExisting] = useState(false);
  const [entries, setEntries] = useState({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    instructorApi.getClasses({ courseId: courseId || 'ALL' }).then((res) => {
      if (res.success && res.data) {
        setCourses(res.data.courses || []);
        setClasses((res.data.classes || []).filter((c) => c.status !== 'CANCELLED'));
      }
    });
  }, [courseId]);

  const loadRoster = useCallback(async () => {
    if (!classId) {
      setRoster([]);
      return;
    }
    setLoading(true);
    setErr('');
    const res = await instructorApi.getClassAttendance(classId);
    if (res.success && res.data) {
      setRoster(res.data.roster || []);
      setHasExisting(Boolean(res.data.hasExistingRecords));
      const map = {};
      (res.data.roster || []).forEach((r) => {
        map[r.learnerId] = { status: r.status || 'PRESENT', remarks: r.remarks || '' };
      });
      setEntries(map);
    } else {
      setErr(res.message || 'Failed to load class roster');
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const markAllPresent = () => {
    setEntries((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        next[id] = { ...next[id], status: 'PRESENT' };
      });
      return next;
    });
  };

  const handleSave = async () => {
    if (hasExisting && !window.confirm('Attendance records already exist for this session. Replace existing records?')) {
      return;
    }
    setErr('');
    setMsg('');
    const records = Object.entries(entries).map(([learnerId, val]) => ({
      learnerId,
      status: val.status,
      remarks: val.remarks,
    }));
    const res = await instructorApi.saveClassAttendance(classId, records);
    if (!res.success) {
      setErr(res.message || 'Failed to save attendance');
      return;
    }
    setMsg(`Attendance saved for ${res.data?.savedCount || records.length} learner(s).`);
    loadRoster();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/attendance" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Attendance</Link>
        {roster.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="inst-btn-secondary" onClick={markAllPresent}>Mark All Present</button>
            <button type="button" className="inst-btn-primary" onClick={handleSave}><Save size={14} /> Save Attendance</button>
          </div>
        )}
      </div>

      <div className="inst-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Course</label>
          <select
            value={courseId}
            onChange={(e) => { setCourseId(e.target.value); setClassId(''); setSearchParams({}); }}
            style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }}
          >
            <option value="">All Courses</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Class Session *</label>
          <select
            value={classId}
            onChange={(e) => { setClassId(e.target.value); setSearchParams(e.target.value ? { classId: e.target.value } : {}); }}
            style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }}
          >
            <option value="">-- Select a scheduled class --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.title} ({new Date(c.startTime).toLocaleDateString()})</option>
            ))}
          </select>
        </div>
      </div>

      {err && <div className="inst-card" style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertCircle size={15} /> {err}</div>}
      {msg && <div className="inst-card" style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={15} /> {msg}</div>}

      {loading ? (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      ) : !classId ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
          Select a scheduled class session above to load enrolled learners.
        </div>
      ) : roster.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
          No learners enrolled in this course.
        </div>
      ) : (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((r) => (
                <tr key={r.learnerId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{r.firstName} {r.lastName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{r.email}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <select
                      value={entries[r.learnerId]?.status || 'PRESENT'}
                      onChange={(e) => setEntries((p) => ({ ...p, [r.learnerId]: { ...p[r.learnerId], status: e.target.value } }))}
                      style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid var(--color-border)', background: 'var(--color-bg-surface)', color: 'var(--color-text-primary)' }}
                    >
                      <option value="PRESENT">PRESENT</option>
                      <option value="ABSENT">ABSENT</option>
                      <option value="LATE">LATE</option>
                      <option value="EXCUSED">EXCUSED</option>
                    </select>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <input
                      type="text"
                      placeholder="Optional remarks..."
                      value={entries[r.learnerId]?.remarks || ''}
                      onChange={(e) => setEntries((p) => ({ ...p, [r.learnerId]: { ...p[r.learnerId], remarks: e.target.value } }))}
                      style={{ width: '100%', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid var(--color-border)', background: 'var(--color-bg-surface)', color: 'var(--color-text-primary)' }}
                    />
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
