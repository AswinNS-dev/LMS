import React from 'react';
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
} from 'lucide-react';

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
        }`}
      >
        <div className="inst-sidebar-brand">
          <Link to="/instructor" className="inst-brand-link" onClick={onCloseMobile}>
            <div className="inst-brand-mark">T</div>
            {!collapsed && (
              <div className="inst-brand-meta">
                <span className="inst-brand-name">TETRAVATE</span>
                <span className="inst-brand-sub">Instructor</span>
              </div>
            )}
          </Link>
          <button
            type="button"
            className="inst-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="inst-nav-scroll" aria-label="Instructor navigation">
          {INSTRUCTOR_NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              {!collapsed && <div className="inst-nav-group-label">{section.label}</div>}
              <div className="inst-nav-list">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `inst-nav-item ${isActive ? 'active' : ''}`
                      }
                    >
                      <Icon size={18} style={{ flexShrink: 0 }} />
                      {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="inst-sidebar-footer">
          <button
            type="button"
            className="inst-logout-btn"
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
