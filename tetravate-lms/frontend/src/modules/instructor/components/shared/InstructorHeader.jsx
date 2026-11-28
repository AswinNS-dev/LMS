import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Bell, Sun, Moon, ChevronDown, User, Settings, LogOut } from 'lucide-react';

export function InstructorHeader({
  title,
  user,
  organization,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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
        <h1 className="inst-page-title">{title}</h1>
        {organization?.name && <span className="inst-org-chip">{organization.name}</span>}
      </div>

      <div className="inst-header-actions">
        <button
          type="button"
          className="inst-icon-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="inst-icon-btn"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
          >
            <Bell size={17} />
          </button>

          {notifOpen && (
            <div className="inst-dropdown">
              <div className="inst-dropdown-header">
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  Notifications
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  Workspace alerts will appear here
                </div>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', padding: '0.5rem 0' }}>
                No new notifications.
              </div>
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="inst-profile-trigger"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
          >
            <span className="inst-avatar">{initials}</span>
            <span className="inst-profile-name">{displayName}</span>
            <ChevronDown size={14} style={{ color: 'var(--color-text-muted)' }} />
          </button>

          {profileOpen && (
            <div className="inst-dropdown">
              <div className="inst-dropdown-header">
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  {displayName}
                </div>
                <div className="inst-mono-id">{user?.role}</div>
              </div>
              <Link
                to="/instructor/profile"
                className="inst-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <User size={15} />
                My Profile
              </Link>
              <Link
                to="/instructor/settings"
                className="inst-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <Settings size={15} />
                Settings
              </Link>
              <button
                type="button"
                className="inst-dropdown-item"
                style={{ color: 'var(--color-error)' }}
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
