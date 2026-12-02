import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Check, Trash2, ExternalLink, Megaphone, Plus, Send, Edit3 } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const CATEGORIES = [
  { key: '', label: 'All Categories' },
  { key: 'ORGANIZATION_REGISTRATION', label: 'Organization Registration' },
  { key: 'SUBSCRIPTION_EXPIRY', label: 'Subscription Expiry' },
  { key: 'NEW_USER_REGISTRATION', label: 'New User Registration' },
  { key: 'PLATFORM_ALERTS', label: 'Platform Alerts' },
  { key: 'ADMINISTRATIVE_ACTIVITIES', label: 'Administrative Activities' },
];

export function NotificationsPage({ showToast, onUnreadCountChange }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('notifications');
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [category, setCategory] = useState('');
  const [readFilter, setReadFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [annModal, setAnnModal] = useState({ open: false, mode: 'create', item: null });
  const [annForm, setAnnForm] = useState({ title: '', message: '', targetAudience: 'ALL_USERS', targetOrganizationId: '', priority: 'INFO', status: 'DRAFT' });
  const [deleteAnn, setDeleteAnn] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [nRes, aRes, oRes] = await Promise.all([
      platformAdminApi.listNotifications(),
      platformAdminApi.listAnnouncements(),
      platformAdminApi.listOrganizations(),
    ]);
    if (nRes.success) {
      setNotifications(nRes.data.items || []);
      if (onUnreadCountChange) onUnreadCountChange(nRes.data.unreadCount || 0);
    } else {
      showToast(nRes.message || 'Failed to load notifications', 'error');
    }
    if (aRes.success) setAnnouncements(aRes.data.items || []);
    if (oRes.success) setOrganizations(oRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (category && n.category !== category) return false;
      if (readFilter === 'unread' && n.isRead) return false;
      if (readFilter === 'read' && !n.isRead) return false;
      return true;
    });
  }, [notifications, category, readFilter]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = async (item) => {
    const res = await platformAdminApi.markNotificationRead(item.id);
    if (res.success) {
      showToast('Notification marked as read', 'info');
      loadData();
    }
  };

  const handleMarkAllRead = async () => {
    const res = await platformAdminApi.markAllNotificationsRead();
    if (res.success) {
      showToast('All notifications marked as read', 'success');
      loadData();
    }
  };

  const handleArchive = async (item) => {
    const res = await platformAdminApi.archiveNotification(item.id);
    if (res.success) {
      showToast('Notification removed', 'info');
      loadData();
    }
  };

  const openCreateAnn = () => {
    setAnnForm({ title: '', message: '', targetAudience: 'ALL_USERS', targetOrganizationId: '', priority: 'INFO', status: 'DRAFT' });
    setAnnModal({ open: true, mode: 'create', item: null });
  };

  const openEditAnn = (item) => {
    setAnnForm({
      title: item.title,
      message: item.message,
      targetAudience: item.targetAudience || 'ALL_USERS',
      targetOrganizationId: item.targetOrganizationId || '',
      priority: item.priority || 'INFO',
      status: item.status || 'DRAFT',
    });
    setAnnModal({ open: true, mode: 'edit', item });
  };

  const handleAnnSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res =
      annModal.mode === 'edit' && annModal.item
        ? await platformAdminApi.updateAnnouncement(annModal.item.id, annForm)
        : await platformAdminApi.createAnnouncement(annForm);
    setSubmitting(false);
    if (res.success) {
      showToast(annModal.mode === 'edit' ? 'Announcement updated' : 'Announcement saved', 'success');
      setAnnModal({ open: false, mode: 'create', item: null });
      loadData();
    } else {
      showToast(res.message || 'Failed to save announcement', 'error');
    }
  };

  const handlePublishAnn = async (item) => {
    const res = await platformAdminApi.updateAnnouncement(item.id, { status: 'PUBLISHED' });
    if (res.success) {
      showToast(`Published "${item.title}"`, 'success');
      loadData();
    }
  };

  const handleDeleteAnn = async () => {
    if (!deleteAnn) return;
    setSubmitting(true);
    const res = await platformAdminApi.deleteAnnouncement(deleteAnn.id);
    setSubmitting(false);
    setDeleteAnn(null);
    if (res.success) {
      showToast('Announcement deleted', 'info');
      loadData();
    }
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Notifications & Announcements</h1>
          <p className="pa-page-subtitle">
            System-wide alerts, tenant registrations, subscription notices, and platform announcements.
          </p>
        </div>
        <div className="pa-page-actions">
          <span className="pa-badge pa-badge-primary">{unreadCount} Unread</span>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <CheckCheck size={15} /> Mark All Read
          </button>
          <button type="button" className="pa-btn pa-btn-primary" onClick={openCreateAnn}>
            <Plus size={15} /> Create Announcement
          </button>
        </div>
      </div>

      <div className="pa-tabs">
        <button type="button" className={`pa-tab ${activeTab === 'notifications' ? 'active' : ''}`} onClick={() => setActiveTab('notifications')}>
          Notifications ({notifications.length})
        </button>
        <button type="button" className={`pa-tab ${activeTab === 'announcements' ? 'active' : ''}`} onClick={() => setActiveTab('announcements')}>
          Announcements ({announcements.length})
        </button>
      </div>

      {activeTab === 'notifications' ? (
        <div className="pa-card">
          <div className="pa-filter-bar">
            <div className="pa-view-toggle" role="group" aria-label="Read status filter">
              <button type="button" className={readFilter === 'all' ? 'active' : ''} onClick={() => setReadFilter('all')}>
                All ({notifications.length})
              </button>
              <button type="button" className={readFilter === 'unread' ? 'active' : ''} onClick={() => setReadFilter('unread')}>
                Unread ({unreadCount})
              </button>
              <button type="button" className={readFilter === 'read' ? 'active' : ''} onClick={() => setReadFilter('read')}>
                Read ({notifications.length - unreadCount})
              </button>
            </div>

            <select className="pa-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--pa-text-muted)' }}>Loading notifications...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--pa-text-muted)' }}>No notifications in this view.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map((n) => (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '14px 16px',
                    borderRadius: 10,
                    border: '1px solid var(--pa-border)',
                    background: n.isRead ? 'var(--pa-surface)' : 'var(--pa-primary-soft)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--pa-surface)', border: '1px solid var(--pa-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'var(--pa-primary)' }}>
                      <Bell size={16} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ color: 'var(--pa-text-primary)' }}>{n.title}</strong>
                        <StatusBadge value={n.severity} />
                        {!n.isRead && <span className="pa-badge pa-badge-primary">New</span>}
                      </div>
                      <p style={{ margin: '4px 0 6px', color: 'var(--pa-text-body)', fontSize: 13.5 }}>{n.message}</p>
                      <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>
                        {n.category.replace(/_/g, ' ')} • {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {n.actionUrl && (
                      <button type="button" className="pa-btn pa-btn-secondary pa-btn-sm" onClick={() => navigate(n.actionUrl)}>
                        Open <ExternalLink size={12} />
                      </button>
                    )}
                    {!n.isRead && (
                      <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-success)' }} title="Mark as read" onClick={() => handleMarkRead(n)}>
                        <Check size={14} />
                      </button>
                    )}
                    <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-error)' }} title="Delete notification" onClick={() => handleArchive(n)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="pa-card">
          {announcements.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--pa-text-muted)' }}>No announcements created yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {announcements.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '14px 16px',
                    borderRadius: 10,
                    border: '1px solid var(--pa-border)',
                    background: 'var(--pa-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--pa-primary-soft)', color: 'var(--pa-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Megaphone size={16} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ color: 'var(--pa-text-primary)' }}>{a.title}</strong>
                        <StatusBadge value={a.status} />
                        <StatusBadge value={a.priority} />
                      </div>
                      <p style={{ margin: '4px 0 6px', color: 'var(--pa-text-body)', fontSize: 13.5 }}>{a.message}</p>
                      <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>
                        Audience: {a.targetAudience.replace(/_/g, ' ')} • By {a.createdBy} • {new Date(a.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {a.status === 'DRAFT' && (
                      <button type="button" className="pa-btn pa-btn-primary pa-btn-sm" onClick={() => handlePublishAnn(a)}>
                        <Send size={12} /> Publish
                      </button>
                    )}
                    <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30 }} title="Edit" onClick={() => openEditAnn(a)}>
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-error)' }} title="Delete" onClick={() => setDeleteAnn(a)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={annModal.open}
        title={annModal.mode === 'edit' ? 'Edit Announcement' : 'Create Platform Announcement'}
        onClose={() => setAnnModal({ open: false, mode: 'create', item: null })}
        maxWidth={560}
        footer={
          <>
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setAnnModal({ open: false, mode: 'create', item: null })}>Cancel</button>
            <button type="submit" form="pa-ann-form" className="pa-btn pa-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Announcement'}
            </button>
          </>
        }
      >
        <form id="pa-ann-form" onSubmit={handleAnnSubmit}>
          <div className="pa-form-group">
            <label className="pa-form-label">Title *</label>
            <input className="pa-input" required value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} placeholder="Announcement headline" />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Message *</label>
            <textarea className="pa-textarea" required value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} placeholder="Announcement details..." />
          </div>
          <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
            <div className="pa-form-group">
              <label className="pa-form-label">Target Audience</label>
              <select className="pa-select" value={annForm.targetAudience} onChange={(e) => setAnnForm({ ...annForm, targetAudience: e.target.value })}>
                <option value="ALL_USERS">All Users</option>
                <option value="ORG_ADMINS">Organization Admins</option>
                <option value="INSTRUCTORS">Instructors</option>
                <option value="LEARNERS">Learners</option>
              </select>
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Target Organization (Optional)</label>
              <select className="pa-select" value={annForm.targetOrganizationId} onChange={(e) => setAnnForm({ ...annForm, targetOrganizationId: e.target.value })}>
                <option value="">All Organizations</option>
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Priority</label>
              <select className="pa-select" value={annForm.priority} onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value })}>
                <option value="INFO">Info</option>
                <option value="WARNING">Warning</option>
                <option value="SUCCESS">Success</option>
              </select>
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Status</label>
              <select className="pa-select" value={annForm.status} onChange={(e) => setAnnForm({ ...annForm, status: e.target.value })}>
                <option value="DRAFT">Save as Draft</option>
                <option value="PUBLISHED">Publish Immediately</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteAnn)}
        title="Delete Announcement"
        message={`Delete "${deleteAnn?.title}"?`}
        confirmLabel="Delete"
        variant="danger"
        loading={submitting}
        onConfirm={handleDeleteAnn}
        onCancel={() => setDeleteAnn(null)}
      />
    </div>
  );
}
