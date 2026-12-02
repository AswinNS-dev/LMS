import React, { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  Users,
  FileText,
  ClipboardCheck,
  CheckSquare,
  Calendar,
  UserCheck,
  Megaphone,
  MessageSquare,
  BarChart3,
  FileSpreadsheet,
  User,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { Tooltip } from './ui';

export const INSTRUCTOR_NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/instructor', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Teaching',
    items: [
      { label: 'My Courses', to: '/instructor/courses', icon: BookOpen },
      { label: 'Course Content', to: '/instructor/content', icon: FolderKanban },
      { label: 'My Learners', to: '/instructor/learners', icon: Users },
    ],
  },
  {
    label: 'Assessment',
    items: [
      { label: 'Assignments', to: '/instructor/assignments', icon: FileText },
      { label: 'Quizzes & Tests', to: '/instructor/assessments', icon: ClipboardCheck },
      { label: 'Grading', to: '/instructor/grading', icon: CheckSquare },
    ],
  },
  {
    label: 'Classroom',
    items: [
      { label: 'Schedule & Classes', to: '/instructor/schedule', icon: Calendar },
      { label: 'Attendance', to: '/instructor/attendance', icon: UserCheck },
      { label: 'Announcements', to: '/instructor/announcements', icon: Megaphone },
      { label: 'Messages', to: '/instructor/messages', icon: MessageSquare },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Analytics & Reports', to: '/instructor/analytics', icon: BarChart3 },
      { label: 'Export Reports', to: '/instructor/reports', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'My Profile', to: '/instructor/profile', icon: User },
      { label: 'Settings', to: '/instructor/settings', icon: Settings },
    ],
  },
];

export function InstructorSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) {
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleEscape = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileOpen, onCloseMobile]);

  const tooltipsEnabled = collapsed && !mobileOpen;

  return (
    <>
      <div
        className={`inst-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`inst-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`.trim()}
        aria-label="Instructor sidebar"
      >
        <div className="inst-sidebar-brand">
          <Link to="/instructor" className="inst-brand-link" onClick={onCloseMobile}>
            <div className="inst-brand-mark" aria-hidden="true">T</div>
            <div className="inst-brand-meta">
              <span className="inst-brand-name">TETRAVATE</span>
              <span className="inst-brand-sub">Instructor</span>
            </div>
          </Link>

          <button
            type="button"
            className="inst-collapse-btn"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={17} />
          </button>

          <button
            type="button"
            className="inst-drawer-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={17} />
          </button>
        </div>

        <div className="inst-sidebar-expand-row">
          <Tooltip content="Expand sidebar" disabled={!tooltipsEnabled}>
            <button
              type="button"
              className="inst-collapse-btn"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={17} />
            </button>
          </Tooltip>
        </div>

        <nav className="inst-nav-scroll" aria-label="Instructor navigation">
          {INSTRUCTOR_NAV_SECTIONS.map((section, sectionIdx) => (
            <div key={section.label}>
              {sectionIdx > 0 && <div className="inst-nav-divider" aria-hidden="true" />}
              <div className="inst-nav-group-label">{section.label}</div>
              <div className="inst-nav-list">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Tooltip key={item.to} content={item.label} disabled={!tooltipsEnabled}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        aria-label={tooltipsEnabled ? item.label : undefined}
                        className={({ isActive }) =>
                          `inst-nav-item ${isActive ? 'active' : ''}`.trim()
                        }
                      >
                        <Icon size={17} className="inst-nav-item-icon" aria-hidden="true" />
                        <span className="inst-nav-item-label">{item.label}</span>
                      </NavLink>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="inst-sidebar-footer">
          <Tooltip content="Logout" disabled={!tooltipsEnabled}>
            <button
              type="button"
              className="inst-logout-btn"
              onClick={onLogout}
              aria-label="Logout"
            >
              <LogOut size={17} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span className="inst-logout-label">Logout</span>
            </button>
          </Tooltip>
        </div>
      </aside>
    </>
  );
}
