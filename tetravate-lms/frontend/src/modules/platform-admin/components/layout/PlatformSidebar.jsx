import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Layers, PanelLeftClose, PanelLeftOpen, Sun, Moon, X } from 'lucide-react';
import { PLATFORM_ADMIN_PATHS, PLATFORM_NAV_ITEMS } from '../../constants/navigationItems';

export function PlatformSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadNotifications = 0,
  resolvedTheme,
  onToggleTheme,
  adminUser,
}) {
  const sections = ['Overview', 'Tenant Operations', 'Billing & Insights', 'Governance', 'Security'];
  const initials = `${adminUser?.firstName?.[0] || 'A'}${adminUser?.lastName?.[0] || 'M'}`;

  return (
    <>
      <div
        className={`pa-sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`pa-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="pa-sidebar-brand">
          <Link to={PLATFORM_ADMIN_PATHS.DASHBOARD} className="pa-brand-mark" onClick={onCloseMobile}>
            <div className="pa-brand-logo">
              <Layers size={18} />
            </div>
            {!collapsed && (
              <div>
                <div className="pa-brand-title">TETRAVATE LMS</div>
                <div className="pa-brand-subtitle">Platform Admin</div>
              </div>
            )}
          </Link>

          {mobileOpen && (
            <button
              type="button"
              className="pa-icon-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="pa-sidebar-nav" aria-label="Platform Admin Navigation">
          {sections.map((section) => {
            const items = PLATFORM_NAV_ITEMS.filter((i) => i.section === section);
            return (
              <div key={section}>
                {!collapsed && <div className="pa-nav-section-label">{section}</div>}
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.key}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      onClick={onCloseMobile}
                      className={({ isActive }) => `pa-nav-item ${isActive ? 'active' : ''}`}
                    >
                      <Icon size={18} style={{ flexShrink: 0 }} />
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && item.key === 'notifications' && unreadNotifications > 0 && (
                        <span className="pa-nav-badge">{unreadNotifications}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="pa-sidebar-footer">
          {!collapsed && (
            <Link
              to={PLATFORM_ADMIN_PATHS.PROFILE}
              className="pa-sidebar-profile"
              onClick={onCloseMobile}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: 'var(--pa-primary)',
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {adminUser?.firstName || 'Aarav'} {adminUser?.lastName || 'Mehta'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--pa-text-muted)' }}>Global Admin</div>
              </div>
            </Link>
          )}

          <div className="pa-sidebar-controls" style={{ justifyContent: collapsed ? 'center' : 'space-between' }}>
            {!collapsed && (
              <button
                type="button"
                className="pa-btn pa-btn-secondary pa-btn-sm"
                style={{ flex: 1 }}
                onClick={onToggleTheme}
                title="Toggle theme"
              >
                {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            )}
            <button
              type="button"
              className="pa-icon-btn"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
