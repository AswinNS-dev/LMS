import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, RefreshCw, Search } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { getNotificationMeta, formatRelativeTime } from '../components/shared/notificationUtils';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  FormAlert,
} from '../components/shared/ui';

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'All Types' },
  { value: 'ASSIGNMENT_SUBMISSION', label: 'Assignments' },
  { value: 'ASSESSMENT_SUBMISSION', label: 'Assessments' },
  { value: 'NEW_MESSAGE', label: 'Messages' },
  { value: 'NEW_ENROLLMENT', label: 'Enrollments' },
  { value: 'CLASS_UPDATED', label: 'Schedule' },
];

export function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const limit = 12;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getNotifications({
      type: typeFilter,
      unreadOnly: statusFilter === 'UNREAD',
      search: search.trim(),
      page,
      limit,
    });
    if (res.success && res.data) {
      let list = res.data.items || [];
      if (statusFilter === 'READ') {
        list = list.filter((n) => n.isRead);
      }
      setItems(list);
      setTotal(res.data.total || 0);
      setUnreadCount(res.data.unreadCount || 0);
    } else {
      setError(res.message || 'Failed to load notifications.');
    }
    setLoading(false);
  }, [typeFilter, statusFilter, search, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (notif, e) => {
    if (e) e.stopPropagation();
    if (notif.isRead) return;
    setBusyId(notif.id);
    const res = await instructorApi.markNotificationRead(notif.id);
    setBusyId(null);
    if (res.success) {
      setItems((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
      setUnreadCount(res.data?.unreadCount ?? Math.max(0, unreadCount - 1));
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    const res = await instructorApi.markAllNotificationsRead();
    setMarkingAll(false);
    if (res.success) {
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    }
  };

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await instructorApi.markNotificationRead(notif.id);
      setUnreadCount((c) => Math.max(0, c - 1));
      setItems((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <div className="inst-page-header">
        <div>
          <h2 className="inst-page-heading">Notifications</h2>
          <p className="inst-page-subtitle">
            Stay on top of learner submissions, enrollments, messages, and schedule updates.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button variant="secondary" onClick={loadNotifications} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </Button>
          <Button
            variant="primary"
            onClick={handleMarkAllRead}
            disabled={markingAll || unreadCount === 0}
          >
            <CheckCheck size={15} />
            Mark All Read {unreadCount > 0 ? `(${unreadCount})` : ''}
          </Button>
        </div>
      </div>

      {error && (
        <FormAlert variant="error" title="Could not load notifications" style={{ marginBottom: '1rem' }}>
          {error}
        </FormAlert>
      )}

      <Card style={{ marginBottom: '1rem' }}>
        <div className="inst-filter-bar">
          <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)',
                pointerEvents: 'none',
              }}
            />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search notifications..."
              style={{ paddingLeft: 34 }}
              aria-label="Search notifications"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: 'auto', minWidth: 140 }}
            aria-label="Filter by read status"
          >
            <option value="ALL">All Statuses</option>
            <option value="UNREAD">Unread Only</option>
            <option value="READ">Read Only</option>
          </Select>

          <Select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: 'auto', minWidth: 160 }}
            aria-label="Filter by notification type"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card padding="none">
        {loading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            Loading notifications...
          </div>
        ) : items.length === 0 ? (
          <div className="inst-empty-state" style={{ padding: '3rem 1.5rem' }}>
            <Bell size={34} className="inst-empty-icon" />
            <h3>No notifications found</h3>
            <p className="inst-text-muted">
              {statusFilter === 'UNREAD'
                ? 'You are all caught up — no unread notifications.'
                : 'New submissions, enrollments, and messages will appear here.'}
            </p>
          </div>
        ) : (
          <div className="inst-notif-list-page">
            {items.map((notif) => {
              const meta = getNotificationMeta(notif.type);
              const Icon = meta.icon;
              return (
                <div
                  key={notif.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenNotification(notif)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenNotification(notif);
                    }
                  }}
                  className={`inst-notif-row ${notif.isRead ? '' : 'unread'}`}
                >
                  <div
                    className="inst-notif-type-icon"
                    style={{ background: meta.bg, color: meta.color }}
                  >
                    <Icon size={16} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--color-text-primary)' }}>
                        {notif.title}
                      </span>
                      <Badge variant="neutral">{meta.label}</Badge>
                      {!notif.isRead && <span className="inst-notif-unread-dot" aria-label="Unread" />}
                    </div>
                    <p
                      style={{
                        margin: '4px 0 0',
                        fontSize: 13,
                        color: 'var(--color-text-muted)',
                        lineHeight: 1.45,
                      }}
                    >
                      {notif.message}
                    </p>
                    <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginTop: 6 }}>
                      {formatRelativeTime(notif.createdAt)}
                    </div>
                  </div>

                  {!notif.isRead && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyId === notif.id}
                      onClick={(e) => handleMarkRead(notif, e)}
                      style={{ flexShrink: 0 }}
                    >
                      <Check size={13} />
                      Mark read
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {total > limit && (
          <div className="inst-table-pagination" style={{ padding: '0.85rem 1.25rem' }}>
            <span className="inst-text-muted" style={{ fontSize: 12.5 }}>
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="inst-pagination-controls">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
