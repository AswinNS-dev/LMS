import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, ChevronRight, LogOut, Menu, Settings, UserRound } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { learnerApi } from '../services/learnerApi';
import { Avatar } from './Avatar';
import { GlobalSearch } from './GlobalSearch';
import { ThemeToggle } from './ThemeToggle';

function formatNotifTime(dateInput) {
  if (!dateInput) return '';
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return dt.toLocaleDateString();
}

function pageLabel(pathname) {
  if (pathname.includes('/learn/')) return 'Learning space';
  if (/^\/learner\/courses\/[^/]+$/.test(pathname)) return 'Course details';
  if (pathname.startsWith('/learner/courses')) return 'My Courses';
  if (pathname.startsWith('/learner/quizzes/')) return 'Course quiz';
  if (pathname.startsWith('/learner/assessments/')) return 'Assessment';
  if (pathname.startsWith('/learner/assessments')) return 'Assessments';
  if (pathname.startsWith('/learner/recommendations')) return 'Recommendations';
  if (pathname.startsWith('/learner/ai-assistant')) return 'AI Assistant';
  if (pathname.startsWith('/learner/certificates')) return 'Certificates';
  if (pathname.startsWith('/learner/notifications')) return 'Notifications';
  if (pathname.startsWith('/learner/profile')) return 'Profile';
  if (pathname.startsWith('/learner/settings')) return 'Settings';
  if (pathname.startsWith('/learner/progress')) return 'Progress';
 if (pathname.startsWith('/learner/study-planner')) return 'Study Planner';
 if (pathname.startsWith('/learner/calendar')) return 'Calendar';
 if (pathname.startsWith('/learner/notes')) return 'Notes';
 if (pathname.startsWith('/learner/bookmarks')) return 'Bookmarks';
 if (pathname.startsWith('/learner/flashcards')) return 'Flashcards';
 if (pathname.startsWith('/learner/practice')) return 'Practice';
 if (pathname.startsWith('/learner/discussions')) return 'Discussions';
 if (pathname.startsWith('/learner/achievements')) return 'Achievements';
 if (pathname.startsWith('/learner/leaderboard')) return 'Leaderboard';
 if (pathname.startsWith('/learner/documents')) return 'Documents';
 if (pathname.startsWith('/learner/feedback')) return 'Feedback';
  return 'Dashboard';
}

export function Header({ onMenuClick, unreadCount }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const notifRef = useRef(null);
  const notifTriggerRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    const res = await learnerApi.getNotifications();
    if (res.success && res.data) {
      setNotifItems((res.data.notifications || res.data.items || []).slice(0, 8));
    }
    setNotifLoading(false);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen && !notifOpen) return undefined;
    const handlePointer = (event) => {
      if (
        menuOpen &&
        menuRef.current && !menuRef.current.contains(event.target) &&
        triggerRef.current && !triggerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
      if (
        notifOpen &&
        notifRef.current && !notifRef.current.contains(event.target) &&
        notifTriggerRef.current && !notifTriggerRef.current.contains(event.target)
      ) {
        setNotifOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen, notifOpen]);

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setMenuOpen(false);
    setNotifOpen(next);
    if (next) loadNotifications();
  };

  const handleMarkOneRead = async (notif, e) => {
    if (e) e.stopPropagation();
    if (notif.isRead) return;
    const res = await learnerApi.markNotificationRead(notif.id);
    if (res.success) {
      setNotifItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      window.dispatchEvent(new Event('learner:notifications-updated'));
    }
  };

  const handleMarkAllRead = async () => {
    const res = await learnerApi.markAllNotificationsRead();
    if (res.success) {
      setNotifItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      window.dispatchEvent(new Event('learner:notifications-updated'));
    }
  };

  const handleNotifClick = async (notif) => {
    if (!notif.isRead) {
      await learnerApi.markNotificationRead(notif.id);
      setNotifItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      window.dispatchEvent(new Event('learner:notifications-updated'));
    }
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="lr-header">
      <div className="lr-header__left">
        <button
          type="button"
          className="lr-icon-btn lr-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="lr-breadcrumb" aria-label="Breadcrumb">
          <span className="lr-breadcrumb__root">Learner</span>
          <ChevronRight size={13} aria-hidden="true" />
          <span className="lr-breadcrumb__current">{pageLabel(location.pathname)}</span>
        </div>
      </div>

      <div className="lr-header__search">
 <GlobalSearch />
 </div>

 <div className="lr-header__right">
        <ThemeToggle />
        <div className="lr-notif-wrap">
          <button
            type="button"
            ref={notifTriggerRef}
            className="lr-icon-btn lr-icon-btn--badge"
            onClick={handleToggleNotif}
            aria-haspopup="menu"
            aria-expanded={notifOpen}
            aria-label={
              unreadCount > 0
                ? 'Notifications, ' + unreadCount + ' unread'
                : 'Notifications, none unread'
            }
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="lr-icon-btn__badge" aria-hidden="true">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </button>

          {notifOpen && (
            <div ref={notifRef} className="lr-notif-dropdown" role="menu">
              <div className="lr-notif-dropdown__head">
                <div className="lr-notif-dropdown__title">
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="lr-notif-dropdown__pill">{unreadCount} unread</span>
                  )}
                </div>
                <button
                  type="button"
                  className="lr-notif-dropdown__markall"
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0 || notifLoading}
                >
                  <CheckCheck size={13} />
                  <span>Mark all read</span>
                </button>
              </div>

              <div className="lr-notif-dropdown__list">
                {notifLoading ? (
                  <div className="lr-notif-dropdown__empty">Loading notifications...</div>
                ) : notifItems.length === 0 ? (
                  <div className="lr-notif-dropdown__empty">
                    No notifications yet.
                  </div>
                ) : (
                  notifItems.map((notif) => (
                    <div
                      key={notif.id}
                      role="button"
                      tabIndex={0}
                      className={`lr-notif-dropdown__item ${notif.isRead ? '' : 'is-unread'}`}
                      onClick={() => handleNotifClick(notif)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleNotifClick(notif);
                        }
                      }}
                    >
                      <div className="lr-notif-dropdown__item-top">
                        <span className="lr-notif-dropdown__item-title">{notif.title}</span>
                        {!notif.isRead && <span className="lr-notif-dropdown__dot" aria-label="Unread" />}
                      </div>
                      <p className="lr-notif-dropdown__item-msg">{notif.message}</p>
                      <div className="lr-notif-dropdown__item-foot">
                        <span>{formatNotifTime(notif.createdAt)}</span>
                        {!notif.isRead && (
                          <button
                            type="button"
                            className="lr-notif-dropdown__readbtn"
                            onClick={(e) => handleMarkOneRead(notif, e)}
                          >
                            <Check size={12} />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="lr-notif-dropdown__foot">
                <Link
                  to="/learner/notifications"
                  className="lr-notif-dropdown__viewall"
                  onClick={() => setNotifOpen(false)}
                >
                  View all notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="lr-profile-menu">
          <button
            type="button"
            ref={triggerRef}
            className="lr-profile-trigger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Open account menu"
          >
            <Avatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
            <span className="lr-profile-trigger__text">
              <span className="lr-profile-trigger__name">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="lr-profile-trigger__role">Learner</span>
            </span>
          </button>

          {menuOpen ? (
            <div className="lr-profile-menu__panel" role="menu" ref={menuRef}>
              <div className="lr-profile-menu__head">
                <Avatar firstName={user?.firstName} lastName={user?.lastName} size="md" />
                <div>
                  <p className="lr-profile-menu__name">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="lr-profile-menu__email">{user?.email}</p>
                </div>
              </div>
              <div className="lr-profile-menu__items">
                <Link to="/learner/profile" role="menuitem" className="lr-menu-item">
                  <UserRound size={16} /> Profile
                </Link>
                <Link to="/learner/settings" role="menuitem" className="lr-menu-item">
                  <Settings size={16} /> Settings
                </Link>
                <button type="button" role="menuitem" className="lr-menu-item lr-menu-item--danger" onClick={handleSignOut}>
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
