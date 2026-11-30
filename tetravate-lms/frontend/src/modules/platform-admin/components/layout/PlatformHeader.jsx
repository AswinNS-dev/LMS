import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Monitor,
  Menu,
  ChevronRight,
  User,
  Settings,
  KeyRound,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { PLATFORM_ADMIN_PATHS, PLATFORM_NAV_ITEMS } from '../../constants/navigationItems';

function getBreadcrumb(pathname) {
  const matched = PLATFORM_NAV_ITEMS.find((item) => pathname.startsWith(item.path));
  if (pathname.startsWith('/platform-admin/organizations/')) {
    return { parent: 'Organizations', current: 'Organization Profile' };
  }
  if (pathname.startsWith('/platform-admin/users/')) {
    return { parent: 'User Management', current: 'User Profile' };
  }
  if (pathname.startsWith('/platform-admin/courses/')) {
    return { parent: 'Course Oversight', current: 'Course Details' };
  }
  if (pathname.startsWith('/platform-admin/profile')) {
    return { parent: 'Account', current: 'My Profile' };
  }
  return { parent: null, current: matched?.label || 'Dashboard' };
}

export function PlatformHeader({
  themeMode,
  resolvedTheme,
  onSetThemeMode,
  onOpenMobileMenu,
  unreadNotifications = 0,
  adminUser,
  onSignOut,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const profileRef = useRef(null);
  const themeRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(e.target)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const crumb = getBreadcrumb(location.pathname);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    if (!q) return;
    navigate(`${PLATFORM_ADMIN_PATHS.ORGANIZATIONS}?q=${encodeURIComponent(q)}`);
  };

  const initials = `${adminUser?.firstName?.[0] || 'A'}${adminUser?.lastName?.[0] || 'M'}`;

  return (
    <header className="pa-header">
      <div className="pa-header-left">
        <button
          type="button"
          className="pa-icon-btn pa-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <nav className="pa-breadcrumb" aria-label="Breadcrumb">
          <Link
            to={PLATFORM_ADMIN_PATHS.DASHBOARD}
            style={{ color: 'var(--pa-text-muted)', textDecoration: 'none' }}
          >
            Platform Admin
          </Link>
          {crumb.parent && (
            <>
              <ChevronRight size={14} />
              <span>{crumb.parent}</span>
            </>
          )}
          <ChevronRight size={14} />
          <span className="pa-breadcrumb-current">{crumb.current}</span>
        </nav>
      </div>

      <div className="pa-header-right">
        <form onSubmit={handleSearchSubmit} className="pa-global-search">
          <Search size={15} className="pa-global-search-icon" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search organizations..."
            aria-label="Global search"
          />
        </form>

        {/* Notifications */}
        <button
          type="button"
          className="pa-icon-btn"
          onClick={() => navigate(PLATFORM_ADMIN_PATHS.NOTIFICATIONS)}
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={17} />
          {unreadNotifications > 0 && <span className="pa-unread-dot" />}
        </button>

        {/* Theme Selector (Light / Dark / System) */}
        <div className="pa-dropdown" ref={themeRef}>
          <button
            type="button"
            className="pa-icon-btn"
            onClick={() => setThemeOpen((o) => !o)}
            title="Switch theme"
            aria-label="Switch theme"
          >
            {resolvedTheme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          {themeOpen && (
            <div className="pa-dropdown-menu" style={{ minWidth: 165 }}>
              {[
                { key: 'light', label: 'Light Mode', icon: Sun },
                { key: 'dark', label: 'Dark Mode', icon: Moon },
                { key: 'system', label: 'System Preference', icon: Monitor },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className="pa-dropdown-item"
                    style={{
                      color: active ? 'var(--pa-primary)' : undefined,
                      fontWeight: active ? 600 : 500,
                    }}
                    onClick={() => {
                      onSetThemeMode(opt.key);
                      setThemeOpen(false);
                    }}
                  >
                    <Icon size={15} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="pa-dropdown" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 8px 4px 4px',
              borderRadius: 9,
              border: '1px solid var(--pa-border)',
              background: 'var(--pa-surface)',
              color: 'var(--pa-text-primary)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: 'var(--pa-brand-dark)',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {initials}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {adminUser?.firstName || 'Aarav'} {adminUser?.lastName || 'Mehta'}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--pa-text-muted)' }}>Platform Admin</div>
            </div>
            <ChevronDown size={14} style={{ color: 'var(--pa-text-muted)' }} />
          </button>

          {profileOpen && (
            <div className="pa-dropdown-menu">
              <Link
                to={PLATFORM_ADMIN_PATHS.PROFILE}
                className="pa-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <User size={15} /> My Profile
              </Link>
              <Link
                to={PLATFORM_ADMIN_PATHS.SETTINGS}
                className="pa-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <Settings size={15} /> Account Settings
              </Link>
              <Link
                to={`${PLATFORM_ADMIN_PATHS.PROFILE}?tab=security`}
                className="pa-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <KeyRound size={15} /> Change Password
              </Link>
              <div style={{ height: 1, background: 'var(--pa-border)', margin: '4px 0' }} />
              <button
                type="button"
                className="pa-dropdown-item"
                style={{ color: 'var(--pa-error)' }}
                onClick={() => {
                  setProfileOpen(false);
                  onSignOut();
                }}
              >
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
