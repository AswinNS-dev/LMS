import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  BookOpen,
  Layers,
  UserPlus,
  BarChart3,
  CalendarDays,
  Award,
  Bell,
  Settings,
  User,
  LogOut,
  X,
} from 'lucide-react';
import { NAV_GROUPS } from '../../constants/navigationItems';
import { useAuth } from '../../../../hooks/useAuth';

const ICON_MAP = {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  BookOpen,
  Layers,
  UserPlus,
  BarChart3,
  CalendarDays,
  Award,
  Bell,
  Settings,
  User,
};

export const OrganizationSidebar = ({
  isMobileOpen,
  onMobileClose,
  badgeCounts = {},
  tenant,
  onSignOut,
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="org-drawer-backdrop"
          onClick={onMobileClose}
          aria-label="Close Navigation"
        />
      )}

      {/* 280px Vertical Fixed Sidebar */}
      <aside className={`org-sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        {/* Brand Header */}
        <div className="org-sidebar-brand">
          <div className="org-brand-card">
            <div className="org-brand-identity">
              <div className="org-brand-logo-icon">
                {tenant?.shortCode ? tenant.shortCode[0] : 'T'}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="org-brand-title">
                  {tenant?.name || 'Apex Tech Academy'}
                </div>
                <div style={{ fontSize: '10.5px', color: '#BFDBFE', fontWeight: 500, lineHeight: 1.1 }}>
                  Org Admin Portal
                </div>
              </div>
            </div>
            <span className="org-brand-version-badge">
              V1.0
            </span>
          </div>

          {/* Mobile close button */}
          {isMobileOpen && (
            <button
              type="button"
              onClick={onMobileClose}
              className="org-btn-icon"
              style={{ marginLeft: '8px' }}
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Nav Sections */}
        <div className="org-sidebar-scroll custom-scroll">
          {NAV_GROUPS.map((group) => (
            <div key={group.group} className="org-nav-group">
              <div className="org-nav-group-title">
                {group.group}
              </div>
              <ul className="org-nav-list">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                  const badgeValue = item.badgeKey ? badgeCounts[item.badgeKey] : null;

                  let badgeClass = 'org-badge-primary';
                  if (item.badgeType === 'warning') badgeClass = 'org-badge-warning';
                  if (item.badgeType === 'info') badgeClass = 'org-badge-info';

                  return (
                    <li key={item.id}>
                      <NavLink
                        to={item.path}
                        onClick={onMobileClose}
                        title={item.label}
                        className={({ isActive }) =>
                          `org-nav-item ${isActive ? 'active' : ''}`
                        }
                      >
                        <span className="org-nav-item-content">
                          <Icon className="org-nav-item-icon" />
                          <span>{item.label}</span>
                        </span>

                        {badgeValue !== null && badgeValue !== undefined && badgeValue > 0 && (
                          <span className={`org-nav-badge ${badgeClass}`}>
                            {badgeValue}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Sidebar Footer */}
        <div className="org-sidebar-footer">
          <div className="org-seat-info">
            <span style={{ color: 'var(--color-text-muted)' }}>Seat Usage</span>
            <span className="font-mono" style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {badgeCounts.usersCount ? `${400 + badgeCounts.usersCount} / 500` : '409 / 500'}
            </span>
          </div>

          <div className="org-seat-track">
            <div
              className="org-seat-fill"
              style={{ width: '82%' }}
            />
          </div>

          <div className="org-footer-actions">
            <span>Tenant: {tenant?.shortCode || 'AT'}</span>
            <button
              type="button"
              onClick={() => {
                if (onMobileClose) onMobileClose();
                if (onSignOut) {
                  onSignOut();
                } else {
                  logout();
                  navigate('/login', { replace: true });
                }
              }}
              className="org-signout-btn"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default OrganizationSidebar;
