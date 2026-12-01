import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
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
  const location = useLocation();

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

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
