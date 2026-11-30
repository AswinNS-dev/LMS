import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Check, Trash2, ExternalLink } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';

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
  const [notifications, setNotifications] = useState([]);
  const [category, setCategory] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    const res = await platformAdminApi.listNotifications();
    if (res.success) {
      setNotifications(res.data.items || []);
      if (onUnreadCountChange) onUnreadCountChange(res.data.unreadCount || 0);
    } else {
      showToast(res.message || 'Failed to load notifications', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (category && n.category !== category) return false;
      if (unreadOnly && n.isRead) return false;
      return true;
    });
  }, [notifications, category, unreadOnly]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = async (item) => {
    const res = await platformAdminApi.markNotificationRead(item.id);
    if (res.success) {
      showToast('Notification marked as read', 'info');
      loadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    const res = await platformAdminApi.markAllNotificationsRead();
    if (res.success) {
      showToast('All notifications marked as read', 'success');
      loadNotifications();
    }
  };

  const handleArchive = async (item) => {
    const res = await platformAdminApi.archiveNotification(item.id);
    if (res.success) {
      showToast('Notification removed', 'info');
      loadNotifications();
    }
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Notifications</h1>
          <p className="pa-page-subtitle">
            System-wide alerts, tenant registrations, subscription expiry notices, and administrative events.
          </p>
        </div>
        <div className="pa-page-actions">
          <span className="pa-badge pa-badge-primary">{unreadCount} Unread</span>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <CheckCheck size={15} /> Mark All as Read
          </button>
        </div>
      </div>

      <div className="pa-card">
        <div className="pa-filter-bar">
          <select className="pa-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
            Unread only
          </label>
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
    </div>
  );
}
