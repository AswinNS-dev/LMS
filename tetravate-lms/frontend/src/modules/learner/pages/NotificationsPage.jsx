import React, { useMemo, useState } from 'react';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, notifyBadgeChanged, unwrap } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { NotificationItem } from '../components/NotificationItem';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { SectionCard } from '../components/SectionCard';

export function NotificationsPage() {
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getNotifications(),
    []
  );
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState(null);

  const notifications = data?.notifications || [];
  const unreadCount = useMemo(
    () => data?.unreadCount ?? notifications.filter((notification) => !notification.isRead).length,
    [data?.unreadCount, notifications]
  );
  const filtered = useMemo(
    () => (filter === 'unread' ? notifications.filter((notification) => !notification.isRead) : notifications),
    [notifications, filter]
  );

  const markRead = async (notificationId) => {
    const target = notifications.find((notification) => notification.id === notificationId);
    if (!target || target.isRead || busyId) return;

    setBusyId(notificationId);
    setActionError(null);
    setData((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.id === notificationId
          ? { ...notification, isRead: true, readAt: new Date().toISOString() }
          : notification
      ),
      unreadCount: Math.max(0, (previous.unreadCount || 0) - 1),
    }));

    try {
      unwrap(await learnerApi.markNotificationRead(notificationId));
      notifyBadgeChanged();
    } catch (requestError) {
      setActionError({ message: requestError.message, code: requestError.code });
      refetch();
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setActionError(null);
    try {
      unwrap(await learnerApi.markAllNotificationsRead());
      setData((previous) => ({
        ...previous,
        notifications: previous.notifications.map((notification) => ({
          ...notification,
          isRead: true,
          readAt: notification.readAt || new Date().toISOString(),
        })),
        unreadCount: 0,
      }));
      notifyBadgeChanged();
    } catch (requestError) {
      setActionError({ message: requestError.message, code: requestError.code });
    } finally {
      setMarkingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="Notifications" description="Loading your notifications." />
        <LoadingState label="Loading notifications" rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="Notifications" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="lr-page">
      <PageHeader
        title="Notifications"
        description="Enrollment confirmations, certificate updates and assessment announcements from your organization."
        actions={
          <button
            type="button"
            className="lr-btn lr-btn--secondary lr-btn--sm"
            onClick={markAllRead}
            disabled={markingAll || unreadCount === 0}
          >
            <CheckCheck size={15} /> {markingAll ? 'Marking…' : 'Mark all as read'}
          </button>
        }
      />

      {actionError ? (
        <div className="lr-alert lr-alert--error" role="alert">
          <Bell size={17} />
          <span>{actionError.message}</span>
        </div>
      ) : null}

      <SectionCard
        title={unreadCount ? unreadCount + ' unread' : 'All caught up'}
        subtitle={unreadCount ? 'Unread notifications are highlighted.' : 'You have read every notification.'}
      >
        <div className="lr-filter-tabs lr-filter-tabs--plain" role="group" aria-label="Filter notifications">
          <button
            type="button"
            className={'lr-filter-tab' + (filter === 'all' ? ' is-active' : '')}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            All <span className="lr-filter-tab__count">{notifications.length}</span>
          </button>
          <button
            type="button"
            className={'lr-filter-tab' + (filter === 'unread' ? ' is-active' : '')}
            aria-pressed={filter === 'unread'}
            onClick={() => setFilter('unread')}
          >
            Unread <span className="lr-filter-tab__count">{unreadCount}</span>
          </button>
        </div>

        {filtered.length ? (
          <div className="lr-notification-list">
            {filtered.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={markRead}
              />
            ))}
          </div>
        ) : filter === 'unread' ? (
          <EmptyState
            icon={BellOff}
            title="No unread notifications"
            description="You are up to date. Switch to All to review older notifications."
            action={
              <button type="button" className="lr-btn lr-btn--secondary" onClick={() => setFilter('all')}>
                View all notifications
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="You will be notified when you are enrolled in a course or a certificate is issued."
          />
        )}
      </SectionCard>

      <p className="lr-muted lr-text-sm">
        Notifications are created from real enrollment and certificate events. They are scoped to your
        account and organization.
      </p>
    </div>
  );
}
