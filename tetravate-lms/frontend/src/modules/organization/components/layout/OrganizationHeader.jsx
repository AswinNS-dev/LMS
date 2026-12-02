import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, Sun, Moon, Bell, ChevronDown, Check, User, Settings, LogOut, Palette } from 'lucide-react';
import { SCREEN_METADATA } from '../../constants/navigationItems';
import { useAuth } from '../../../../hooks/useAuth';

export const OrganizationHeader = ({
  onToggleMobileSidebar,
  onTogglePaletteDrawer,
  theme,
  onToggleTheme,
  tenant,
  adminProfile,
  onQuickSearch,
  onSignOut,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine active screen from pathname
  const pathSegment = location.pathname.split('/')[2] || 'dashboard';
  const meta = SCREEN_METADATA[pathSegment] || {
    group: 'MAIN',
    label: 'Dashboard Overview',
    title: 'Organization Dashboard',
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && searchInput.trim()) {
      if (onQuickSearch) onQuickSearch(searchInput.trim());
      setSearchInput('');
    }
  };

  return (
    <header className="org-header">
      {/* Left: Mobile Toggle + Breadcrumbs */}
      <div className="org-header-left">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="org-menu-toggle"
          aria-label="Open Navigation Drawer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="org-breadcrumbs">
          <div className="org-breadcrumb-trail">
            <span>TETRAVATE</span>
            <span>/</span>
            <span>{meta.group}</span>
            <span>/</span>
            <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{meta.label}</span>
          </div>
          <h1 className="org-breadcrumb-page-title">
            {meta.title || meta.label}
          </h1>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="org-header-center">
        <div className="org-search-container">
          <Search className="org-search-icon" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchSubmit}
            placeholder="Search users, courses, or batches (Enter)..."
            className="org-search-input"
          />
        </div>
      </div>

      {/* Right: Actions, Theme, Notifications, Profile */}
      <div className="org-header-right">
        {/* Palette Inspector */}
        <button
          type="button"
          onClick={onTogglePaletteDrawer}
          className="org-header-btn"
          title="Inspect Color Palette Tokens"
        >
          <Palette className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
          <span style={{ display: 'none' }} className="sm-inline">Tokens</span>
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="org-header-btn"
          title={theme === 'dark' ? 'Switch to Daylight Theme' : 'Switch to Midnight Theme'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" style={{ color: '#F59E0B' }} />
              <span className="org-header-btn-text">Daylight</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
              <span className="org-header-btn-text">Midnight</span>
            </>
          )}
        </button>

        {/* Notification Popover */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen(prev => !prev)}
            className="org-header-btn"
            style={{ width: '36px', padding: 0, justifyContent: 'center' }}
            title="System Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="org-notif-dot" />
          </button>

          {isNotifOpen && (
            <div className="org-notif-popover">
              <div className="org-notif-header">
                <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)' }}>
                  Notifications
                </span>
                <span className="org-badge org-badge-primary">3 New</span>
              </div>
              <div className="org-notif-list custom-scroll">
                <div className="org-notif-item">
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>2 Pending Enrollments</div>
                  <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>Aarav Sharma requested enrollment in React 18 course.</div>
                </div>
                <div className="org-notif-item">
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Cohort Batch 2026-Q1 Started</div>
                  <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>24 learners commenced Cloud Architecture.</div>
                </div>
                <div className="org-notif-item">
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Monthly Report Ready</div>
                  <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>November completion rate reached 76%.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(prev => !prev)}
            className="org-profile-trigger"
            aria-label="User Account Menu"
          >
            <div className="org-profile-avatar">
              {adminProfile?.avatarText || 'RK'}
            </div>
            <div className="org-profile-meta">
              <div className="org-profile-name">
                {adminProfile?.name || 'Rohan Kapoor'}
              </div>
              <div className="org-profile-role">
                {adminProfile?.role || 'Organization Admin'}
              </div>
            </div>
            <ChevronDown className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
          </button>

          {isProfileOpen && (
            <div className="org-dropdown-menu">
              <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--color-border)', marginBottom: '4px' }}>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-text-primary)' }}>
                  {adminProfile?.name || 'Rohan Kapoor'}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                  {adminProfile?.email || 'admin@apextech.org'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigate('/organization/profile');
                  setIsProfileOpen(false);
                }}
                className="org-dropdown-item"
              >
                <User className="w-4 h-4" />
                <span>My Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('/organization/settings');
                  setIsProfileOpen(false);
                }}
                className="org-dropdown-item"
              >
                <Settings className="w-4 h-4" />
                <span>Org Settings</span>
              </button>

              <div style={{ height: '1px', backgroundColor: 'var(--color-border)', margin: '4px 0' }} />

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  if (onSignOut) {
                    onSignOut();
                  } else {
                    logout();
                    navigate('/login', { replace: true });
                  }
                }}
                className="org-dropdown-item danger"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default OrganizationHeader;
