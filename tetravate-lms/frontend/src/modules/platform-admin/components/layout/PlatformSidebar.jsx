import React from 'react';
import { NavLink } from 'react-router-dom';
import { Layers, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { PLATFORM_NAV_ITEMS } from '../../constants/navigationItems';

export function PlatformSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadNotifications = 0,
}) {
  const sections = ['Overview', 'Tenant Operations', 'Billing & Insights', 'Governance'];

  return (
    <>
      <div
        className={`pa-sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`pa-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="pa-sidebar-brand">
          <div className="pa-brand-mark">
            <div className="pa-brand-logo">
              <Layers size={18} />
            </div>
            {!collapsed && (
              <div>
                <div className="pa-brand-title">TETRAVATE LMS</div>
                <div className="pa-brand-subtitle">Platform Admin</div>
              </div>
            )}
          </div>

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
            <span style={{ fontSize: 11.5, color: 'var(--pa-text-muted)', fontWeight: 500 }}>
              Global Control Plane
            </span>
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
      </aside>
    </>
  );
}
