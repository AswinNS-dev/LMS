import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, Settings, UserRound } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { Avatar } from './Avatar';
import { GlobalSearch } from './GlobalSearch';
import { ThemeToggle } from './ThemeToggle';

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
  const menuRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointer = (event) => {
      if (
        menuRef.current && !menuRef.current.contains(event.target) &&
        triggerRef.current && !triggerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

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
        <Link
          to="/learner/notifications"
          className="lr-icon-btn lr-icon-btn--badge"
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
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </Link>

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
