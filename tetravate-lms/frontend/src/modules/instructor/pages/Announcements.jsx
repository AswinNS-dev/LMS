import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Megaphone, Send, Archive, Edit2, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AnnouncementFormModal } from '../components/teaching/AnnouncementFormModal';

const controlStyle = {
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

const PRIORITY_BADGE = {
  NORMAL: 'inst-badge inst-badge-info',
  IMPORTANT: 'inst-badge inst-badge-warning',
  URGENT: 'inst-badge inst-badge-error',
};

export function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAnnouncements({ courseId, status, search });
    if (res.success && res.data) {
      setAnnouncements(res.data.announcements || []);
      setCourses(res.data.courses || []);
    } else {
      setError(res.message || 'Failed to load announcements');
    }
    setLoading(false);
  }, [courseId, status, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload) => {
    const res = editing
      ? await instructorApi.updateAnnouncement(editing.id, payload)
      : await instructorApi.createAnnouncement(payload);
    if (res.success) loadData();
    return res;
  };

  const handlePublish = async (id) => {
    setActionErr('');
    const res = await instructorApi.publishAnnouncement(id);
    if (!res.success) setActionErr(res.message || 'Failed to publish');
    else loadData();
  };

  const handleArchive = async (id) => {
    setActionErr('');
    const res = await instructorApi.archiveAnnouncement(id);
    if (!res.success) setActionErr(res.message || 'Failed to archive');
    else loadData();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <span style={{ fontSize: '13.5px', color: 'var(--color-text-muted)' }}>
          Publish course-specific announcements to enrolled learners.
        </span>
        <button type="button" className="inst-btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}>
          <Plus size={15} /> New Announcement
        </button>
      </div>

      {actionErr && <div className="inst-card" style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)' }}>{actionErr}</div>}

      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search announcements..." style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }} />
        </div>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={controlStyle}>
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadData}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && announcements.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <Megaphone size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No announcements yet</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Create a course announcement to notify enrolled learners.</p>
        </div>
      )}

      {!error && !loading && announcements.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {announcements.map((a) => (
            <div key={a.id} className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  <span className="inst-badge inst-badge-info">{a.courseTitle}</span>
                  <span className={PRIORITY_BADGE[a.priority] || 'inst-badge'}>{a.priority}</span>
                  <span className={`inst-badge ${a.status === 'PUBLISHED' ? 'inst-badge-success' : a.status === 'ARCHIVED' ? 'inst-badge-error' : 'inst-badge-warning'}`}>
                    {a.status}
                  </span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.3rem' }}>{a.title}</h3>
                <p style={{ fontSize: '13.5px', color: 'var(--color-text-body)' }}>
                  {a.content.length > 180 ? `${a.content.slice(0, 180)}...` : a.content}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <Link to={`/instructor/announcements/${a.id}`} className="inst-btn-secondary">
                  View <ArrowRight size={13} />
                </Link>
                {a.status === 'DRAFT' && (
                  <button type="button" className="inst-btn-primary" onClick={() => handlePublish(a.id)}>
                    <Send size={13} /> Publish
                  </button>
                )}
                {a.status !== 'ARCHIVED' && (
                  <>
                    <button type="button" className="inst-icon-btn" onClick={() => { setEditing(a); setModalOpen(true); }} title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button type="button" className="inst-icon-btn" onClick={() => handleArchive(a.id)} title="Archive">
                      <Archive size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <AnnouncementFormModal
          courses={courses}
          initialData={editing}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
