import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Send, Archive, Edit2 } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AnnouncementFormModal } from '../components/teaching/AnnouncementFormModal';

export function AnnouncementDetails() {
  const { announcementId } = useParams();
  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAnnouncementById(announcementId);
    if (res.success && res.data?.announcement) {
      setAnnouncement(res.data.announcement);
    } else {
      setError(res.message || 'Announcement not found');
    }
    setLoading(false);
  }, [announcementId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />;
  if (error || !announcement) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <p style={{ marginBottom: '1rem' }}>{error}</p>
        <Link to="/instructor/announcements" className="inst-btn-secondary"><ArrowLeft size={14} /> Back</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/announcements" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Announcements</Link>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {announcement.status === 'DRAFT' && (
            <button type="button" className="inst-btn-primary" onClick={async () => { await instructorApi.publishAnnouncement(announcement.id); loadData(); }}>
              <Send size={14} /> Publish
            </button>
          )}
          {announcement.status !== 'ARCHIVED' && (
            <>
              <button type="button" className="inst-btn-secondary" onClick={() => setEditOpen(true)}>
                <Edit2 size={14} /> Edit
              </button>
              <button type="button" className="inst-btn-secondary" onClick={async () => { await instructorApi.archiveAnnouncement(announcement.id); loadData(); }}>
                <Archive size={14} /> Archive
              </button>
            </>
          )}
        </div>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <span className="inst-badge inst-badge-info">{announcement.courseTitle}</span>
          <span className="inst-badge inst-badge-warning">{announcement.priority}</span>
          <span className="inst-badge inst-badge-success">{announcement.status}</span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginBottom: '0.5rem' }}>
          {announcement.title}
        </h2>
        <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          By {announcement.instructorName} · {announcement.publishedAt ? `Published ${new Date(announcement.publishedAt).toLocaleString()}` : `Created ${new Date(announcement.createdAt).toLocaleString()}`}
        </div>
        <div style={{ fontSize: '14px', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{announcement.content}</div>
      </div>

      {editOpen && (
        <AnnouncementFormModal
          initialData={announcement}
          onClose={() => setEditOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.updateAnnouncement(announcement.id, payload);
            if (res.success) loadData();
            return res;
          }}
        />
      )}
    </div>
  );
}
