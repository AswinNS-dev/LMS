import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  Building2,
  Users,
  BookOpen,
  CheckCheck,
  X,
} from 'lucide-react';
import { PLATFORM_ADMIN_PATHS, PLATFORM_NAV_ITEMS } from '../../constants/navigationItems';
import { platformAdminApi } from '../../services/platformAdminApi';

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
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchIndex, setSearchIndex] = useState({ orgs: [], users: [], courses: [], loaded: false });

  const [profileOpen, setProfileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);

  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const themeRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (themeRef.current && !themeRef.current.contains(e.target)) setThemeOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const ensureSearchIndex = async () => {
    if (searchIndex.loaded) return;
    const [oRes, uRes, cRes] = await Promise.all([
      platformAdminApi.listOrganizations(),
      platformAdminApi.listUsers(),
      platformAdminApi.listCourses(),
    ]);
    setSearchIndex({
      orgs: oRes.success ? oRes.data?.items || [] : [],
      users: uRes.success ? uRes.data?.items || [] : [],
      courses: cRes.success ? cRes.data?.items || [] : [],
      loaded: true,
    });
  };

  const crumb = getBreadcrumb(location.pathname);

  const groupedResults = useMemo(() => {
    const q = searchValue.trim().toLowerCase();
    if (!q) {
      return {
        pages: PLATFORM_NAV_ITEMS.slice(0, 5),
        orgs: [],
        users: [],
        courses: [],
      };
    }
    return {
      pages: PLATFORM_NAV_ITEMS.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 3),
      orgs: searchIndex.orgs
        .filter((o) => o.name.toLowerCase().includes(q) || (o.orgCode || '').toLowerCase().includes(q))
        .slice(0, 3),
      users: searchIndex.users
        .filter((u) => `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
        .slice(0, 3),
      courses: searchIndex.courses
        .filter((c) => c.title.toLowerCase().includes(q) || (c.courseCode || '').toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [searchValue, searchIndex]);

  const hasAnyResults =
    groupedResults.pages.length ||
    groupedResults.orgs.length ||
    groupedResults.users.length ||
    groupedResults.courses.length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    if (!q) return;
    setSearchFocused(false);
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
            style={{ color: 'var(--pa-text-muted)', textDecoration: 'none', fontWeight: 500 }}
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

      {/* Center Categorized Global Search */}
      <div className="pa-header-center" ref={searchRef}>
        <form onSubmit={handleSearchSubmit} className="pa-global-search">
          <Search size={15} className="pa-global-search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchValue}
            onFocus={() => {
              setSearchFocused(true);
              ensureSearchIndex();
            }}
            onChange={(e) => {
              setSearchValue(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search organizations, users, courses..."
            aria-label="Global search"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => setSearchValue('')}
              aria-label="Clear search"
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                color: 'var(--pa-text-muted)',
                cursor: 'pointer',
                padding: 2,
              }}
            >
              <X size={14} />
            </button>
          ) : (
            <span className="pa-kbd">Ctrl K</span>
          )}

          {searchFocused && (
            <div className="pa-command-results">
              {!hasAnyResults ? (
                <div style={{ padding: 16, textAlign: 'center', fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
                  No matching records found for &ldquo;{searchValue}&rdquo;
                </div>
              ) : (
                <>
                  {groupedResults.pages.length > 0 && (
                    <div>
                      <div className="pa-command-group-label">Navigation</div>
                      {groupedResults.pages.map((p) => {
                        const Icon = p.icon;
                        return (
                          <button
                            key={p.key}
                            type="button"
                            className="pa-dropdown-item"
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchValue('');
                              navigate(p.path);
                            }}
                          >
                            <Icon size={14} style={{ color: 'var(--pa-primary)' }} />
                            <span>{p.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {groupedResults.orgs.length > 0 && (
                    <div>
                      <div className="pa-command-group-label">Organizations</div>
                      {groupedResults.orgs.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          className="pa-dropdown-item"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchValue('');
                            navigate(`/platform-admin/organizations/${o.id}`);
                          }}
                        >
                          <Building2 size={14} style={{ color: 'var(--pa-primary)' }} />
                          <span style={{ flex: 1 }}>{o.name}</span>
                          <span className="pa-mono" style={{ color: 'var(--pa-text-muted)' }}>{o.orgCode}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {groupedResults.users.length > 0 && (
                    <div>
                      <div className="pa-command-group-label">Users</div>
                      {groupedResults.users.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className="pa-dropdown-item"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchValue('');
                            navigate(`/platform-admin/users/${u.id}`);
                          }}
                        >
                          <Users size={14} style={{ color: 'var(--pa-info)' }} />
                          <span style={{ flex: 1 }}>{u.firstName} {u.lastName}</span>
                          <span style={{ fontSize: 11.5, color: 'var(--pa-text-muted)' }}>{u.role}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {groupedResults.courses.length > 0 && (
                    <div>
                      <div className="pa-command-group-label">Courses</div>
                      {groupedResults.courses.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="pa-dropdown-item"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchValue('');
                            navigate(`/platform-admin/courses/${c.id}`);
                          }}
                        >
                          <BookOpen size={14} style={{ color: 'var(--pa-success)' }} />
                          <span style={{ flex: 1 }}>{c.title}</span>
                          <span className="pa-mono" style={{ color: 'var(--pa-text-muted)' }}>{c.courseCode}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </form>
      </div>

      {/* Right Controls */}
      <div className="pa-header-right">
        {/* Theme Selector */}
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
            <div className="pa-dropdown-menu" style={{ minWidth: 170 }}>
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

        {/* Notifications Dropdown */}
        <div className="pa-dropdown" ref={notifRef}>
          <button
            type="button"
            className="pa-icon-btn"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) {
                platformAdminApi.listNotifications().then((res) => {
                  if (res.success) setRecentNotifs((res.data?.items || []).slice(0, 5));
                });
              }
            }}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unreadNotifications > 0 && <span className="pa-unread-dot" />}
          </button>

          {notifOpen && (
            <div className="pa-dropdown-menu" style={{ width: 320, padding: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px 8px', borderBottom: '1px solid var(--pa-border)' }}>
                <strong style={{ fontSize: 13, color: 'var(--pa-text-primary)' }}>Notifications</strong>
                <button
                  type="button"
                  className="pa-btn pa-btn-ghost pa-btn-sm"
                  style={{ height: 24, fontSize: 11.5 }}
                  onClick={() => {
                    platformAdminApi.markAllNotificationsRead().then(() => {
                      setRecentNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
                    });
                  }}
                >
                  <CheckCheck size={13} /> Mark all read
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: '8px 0', maxHeight: 240, overflowY: 'auto' }}>
                {recentNotifs.length === 0 ? (
                  <div style={{ padding: 16, textAlign: 'center', fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
                    No recent notifications
                  </div>
                ) : (
                  recentNotifs.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="pa-dropdown-item"
                      style={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: 2,
                        background: n.isRead ? 'transparent' : 'var(--pa-primary-soft)',
                      }}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(n.actionUrl || PLATFORM_ADMIN_PATHS.NOTIFICATIONS);
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--pa-text-primary)' }}>{n.title}</span>
                      <span style={{ fontSize: 11.5, color: 'var(--pa-text-muted)', whiteSpace: 'normal', lineHeight: 1.35 }}>
                        {n.message}
                      </span>
                    </button>
                  ))
                )}
              </div>
              <Link
                to={PLATFORM_ADMIN_PATHS.NOTIFICATIONS}
                className="pa-btn pa-btn-secondary pa-btn-sm"
                style={{ width: '100%' }}
                onClick={() => setNotifOpen(false)}
              >
                View All Notifications
              </Link>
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
              padding: '4px 10px 4px 4px',
              borderRadius: 10,
              border: '1px solid var(--pa-border)',
              background: 'var(--pa-surface)',
              color: 'var(--pa-text-primary)',
              cursor: 'pointer',
              height: 36,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: 'var(--pa-primary)',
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
