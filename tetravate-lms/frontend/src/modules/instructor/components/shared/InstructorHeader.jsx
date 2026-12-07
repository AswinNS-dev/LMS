import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import { instructorApi } from '../../services/instructorApi';
import { getNotificationMeta, formatRelativeTime } from './notificationUtils';
import {
  Dropdown,
  DropdownHeader,
  DropdownDivider,
  DropdownItem,
  Badge,
  Tooltip,
} from './ui';

export function InstructorHeader({
  title,
  breadcrumbs = [],
  user,
  organization,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onLogout,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const loadUnreadCount = useCallback(async () => {
    const res = await instructorApi.getUnreadNotificationCount();
    if (res.success && res.data) {
      setUnreadCount(Number(res.data.unreadCount || 0));
    }
  }, []);

  const loadDropdownNotifications = useCallback(async () => {
    setNotifLoading(true);
    setNotifError('');
    const res = await instructorApi.getNotifications({ page: 1, limit: 8 });
    if (res.success && res.data) {
      setNotifications(res.data.items || []);
      setUnreadCount(Number(res.data.unreadCount || 0));
    } else {
      setNotifError(res.message || 'Unable to load notifications.');
    }
    setNotifLoading(false);
  }, []);

  useEffect(() => {
    setProfileOpen(false);
    setNotifOpen(false);
    loadUnreadCount();
  }, [location.pathname, loadUnreadCount]);

  const handleToggleNotifications = () => {
    const next = !notifOpen;
    setProfileOpen(false);
    setNotifOpen(next);
    if (next) {
      loadDropdownNotifications();
    }
  };

  const handleMarkRead = async (notif, e) => {
    if (e) e.stopPropagation();
    if (notif.isRead) return;
    const res = await instructorApi.markNotificationRead(notif.id);
    if (res.success) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
      setUnreadCount(res.data?.unreadCount ?? Math.max(0, unreadCount - 1));
    }
  };

  const handleMarkAllRead = async () => {
    const res = await instructorApi.markAllNotificationsRead();
    if (res.success) {
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await instructorApi.markNotificationRead(notif.id);
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
    }
    setNotifOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const initials = `${user?.firstName?.[0] || user?.email?.[0] || 'I'}${
    user?.lastName?.[0] || ''
  }`.toUpperCase();

  const displayName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.email || 'Instructor';

  return (
    <header className="inst-header">
      <div className="inst-header-left">
        <button
          type="button"
          className="inst-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="inst-header-heading">
          {breadcrumbs.length > 0 && (
            <nav className="inst-breadcrumbs" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 && <ChevronRight size={12} aria-hidden="true" />}
                    {isLast || !crumb.to ? (
                      <span className={isLast ? 'inst-breadcrumb-current' : ''}>
                        {crumb.label}
                      </span>
                    ) : (
                      <Link to={crumb.to} className="inst-breadcrumb-link">
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          )}

          <div className="inst-title-row">
            <h1 className="inst-page-title">{title}</h1>
            {organization?.name && (
              <span className="inst-org-chip" title={organization.name}>
                {organization.name}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="inst-header-actions">
        <Tooltip
          placement="bottom"
          content={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          <button
            type="button"
            className="inst-icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </Tooltip>

        <Dropdown
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          menuClassName="inst-notif-dropdown"
          trigger={
            <Tooltip placement="bottom" content="Notifications">
              <button
                type="button"
                className="inst-icon-btn inst-notif-bell-btn"
                onClick={handleToggleNotifications}
                aria-haspopup="menu"
                aria-expanded={notifOpen}
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} unread)`
                    : 'Notifications'
                }
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="inst-notif-badge" aria-hidden="true">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            </Tooltip>
          }
        >
          <div className="inst-notif-dropdown-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--color-text-primary)' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <Badge variant="primary">{unreadCount} unread</Badge>
              )}
            </div>
            <button
              type="button"
              className="inst-notif-mark-all-btn"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || notifLoading}
            >
              <CheckCheck size={13} />
              <span>Mark all read</span>
            </button>
          </div>

          <div className="inst-notif-dropdown-list">
            {notifLoading ? (
              <div className="inst-notif-empty">Loading notifications...</div>
            ) : notifError ? (
              <div className="inst-notif-empty" style={{ color: 'var(--color-error)' }}>
                <div>{notifError}</div>
                <button
                  type="button"
                  className="inst-notif-retry-btn"
                  onClick={loadDropdownNotifications}
                >
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="inst-notif-empty">
                No notifications yet. Submissions, enrollments, and messages will appear here.
              </div>
            ) : (
              notifications.map((notif) => {
                const meta = getNotificationMeta(notif.type);
                const Icon = meta.icon;
                return (
                  <div
                    key={notif.id}
                    role="button"
                    tabIndex={0}
                    className={`inst-notif-item ${notif.isRead ? '' : 'unread'}`}
                    onClick={() => handleNotificationClick(notif)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleNotificationClick(notif);
                      }
                    }}
                  >
                    <div
                      className="inst-notif-type-icon"
                      style={{ background: meta.bg, color: meta.color }}
                    >
                      <Icon size={14} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span className="inst-notif-item-title">{notif.title}</span>
                        {!notif.isRead && <span className="inst-notif-unread-dot" aria-label="Unread" />}
                      </div>
                      <p className="inst-notif-item-desc">{notif.message}</p>
                      <div className="inst-notif-item-foot">
                        <span>{formatRelativeTime(notif.createdAt)}</span>
                        {!notif.isRead && (
                          <button
                            type="button"
                            className="inst-notif-read-btn"
                            onClick={(e) => handleMarkRead(notif, e)}
                            aria-label="Mark notification as read"
                          >
                            <Check size={12} />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="inst-notif-dropdown-footer">
            <Link
              to="/instructor/notifications"
              className="inst-notif-view-all"
              onClick={() => setNotifOpen(false)}
            >
              View all notifications
            </Link>
          </div>
        </Dropdown>

        <Dropdown
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          trigger={
            <button
              type="button"
              className="inst-profile-trigger"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label="Account menu"
            >
              <span className="inst-avatar" aria-hidden="true">{initials}</span>
              <span className="inst-profile-name">{displayName}</span>
              <ChevronDown size={14} style={{ color: 'var(--color-text-muted)' }} aria-hidden="true" />
            </button>
          }
        >
          <DropdownHeader>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {displayName}
            </div>
            {user?.email && (
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', wordBreak: 'break-all', marginTop: '1px' }}>
                {user.email}
              </div>
            )}
            <div style={{ marginTop: '0.4rem' }}>
              <Badge variant="primary">{user?.role || 'INSTRUCTOR'}</Badge>
            </div>
          </DropdownHeader>

          <DropdownItem
            as={Link}
            to="/instructor/profile"
            onClick={() => setProfileOpen(false)}
          >
            <User size={15} />
            My Profile
          </DropdownItem>
          <DropdownItem
            as={Link}
            to="/instructor/settings"
            onClick={() => setProfileOpen(false)}
          >
            <Settings size={15} />
            Settings
          </DropdownItem>

          <DropdownDivider />

          <DropdownItem
            danger
            onClick={() => {
              setProfileOpen(false);
              onLogout();
            }}
          >
            <LogOut size={15} />
            Logout
          </DropdownItem>
        </Dropdown>
      </div>
    </header>
  );
}
