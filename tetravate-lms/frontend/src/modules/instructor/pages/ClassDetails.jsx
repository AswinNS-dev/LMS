import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, ExternalLink, Edit2, XCircle, UserCheck, MapPin, Video } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { ClassFormModal } from '../components/teaching/ClassFormModal';

export function ClassDetails() {
  const { classId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getClassById(classId);
    if (res.success && res.data?.classSession) {
      setData(res.data);
    } else {
      setError(res.message || 'Class not found');
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleCancel = async () => {
    const res = await instructorApi.cancelClass(classId);
    if (res.success) loadDetails();
  };

  if (loading) return <div className="inst-card" style={{ height: '220px', opacity: 0.65 }} />;
  if (error || !data) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <p style={{ marginBottom: '1rem' }}>{error}</p>
        <Link to="/instructor/schedule" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Schedule</Link>
      </div>
    );
  }

  const { classSession, enrolledLearners, attendanceSummary } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/schedule" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Schedule</Link>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {classSession.status !== 'CANCELLED' && (
            <>
              <Link to={`/instructor/attendance?classId=${classSession.id}`} className="inst-btn-primary">
                <UserCheck size={14} /> Mark Attendance
              </Link>
              <button type="button" className="inst-btn-secondary" onClick={() => setEditOpen(true)}>
                <Edit2 size={14} /> Edit
              </button>
              <button type="button" className="inst-btn-secondary" style={{ color: 'var(--color-error)' }} onClick={handleCancel}>
                <XCircle size={14} /> Cancel Class
              </button>
            </>
          )}
        </div>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
          <span className="inst-badge inst-badge-info">{classSession.courseTitle}</span>
          <span className={`inst-badge ${classSession.status === 'CANCELLED' ? 'inst-badge-error' : 'inst-badge-success'}`}>
            {classSession.status}
          </span>
          <span className="inst-badge inst-badge-info">
            {classSession.classType === 'ONLINE' ? <Video size={12} /> : <MapPin size={12} />} {classSession.classType}
          </span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginBottom: '0.4rem' }}>{classSession.title}</h2>
        <div style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
          <Calendar size={14} /> {new Date(classSession.startTime).toLocaleString()} – {new Date(classSession.endTime).toLocaleString()}
        </div>
        {classSession.description && <p style={{ fontSize: '14px', marginBottom: '0.75rem' }}>{classSession.description}</p>}
        {classSession.location && <div style={{ fontSize: '13px', marginBottom: '0.5rem' }}>Location: <strong>{classSession.location}</strong></div>}
        {classSession.meetingUrl && (
          <a href={classSession.meetingUrl} target="_blank" rel="noreferrer" className="inst-btn-secondary">
            <ExternalLink size={14} /> Join Meeting Link
          </a>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Enrolled</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700 }}>{attendanceSummary.totalEnrolled}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Present</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-success)' }}>{attendanceSummary.presentCount}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Absent</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-error)' }}>{attendanceSummary.absentCount}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Late / Excused</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-warning)' }}>{attendanceSummary.lateCount + attendanceSummary.excusedCount}</div>
        </div>
      </div>

      <div className="inst-card">
        <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>Enrolled Learners ({enrolledLearners.length})</h3>
        {enrolledLearners.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No learners enrolled in this course yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {enrolledLearners.map((l) => (
              <div key={l.learnerId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', padding: '0.45rem 0', borderBottom: '1px solid var(--color-border)' }}>
                <span><strong>{l.firstName} {l.lastName}</strong> ({l.email})</span>
                <Link to={`/instructor/attendance/learners/${l.learnerId}`} style={{ color: 'var(--color-primary)', fontSize: '12.5px', textDecoration: 'none' }}>Attendance History</Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {editOpen && (
        <ClassFormModal
          initialData={classSession}
          onClose={() => setEditOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.updateClass(classId, payload);
            if (res.success) loadDetails();
            return res;
          }}
        />
      )}
    </div>
  );
}
