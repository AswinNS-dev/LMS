import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { InstructorSidebar, INSTRUCTOR_NAV_SECTIONS } from './InstructorSidebar';
import { InstructorHeader } from './InstructorHeader';
import '../../styles/instructor.css';

function resolvePageTitle(pathname) {
  for (const section of INSTRUCTOR_NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.end ? pathname === item.to : pathname.startsWith(item.to)) {
        return item.label;
      }
    }
  }
  return 'Instructor Workspace';
}

export function InstructorLayout() {
  const { user, organization, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const title = resolvePageTitle(location.pathname);

  return (
    <div className="inst-shell">
      <InstructorSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="inst-main">
        <InstructorHeader
          title={title}
          user={user}
          organization={organization}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="inst-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
