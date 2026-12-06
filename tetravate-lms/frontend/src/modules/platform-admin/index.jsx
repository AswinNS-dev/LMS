import React, { useState, useCallback, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './styles/platformAdmin.css';
import { useAuth } from '../../hooks/useAuth';
import { usePlatformTheme } from './hooks/usePlatformTheme';
import { platformAdminApi } from './services/platformAdminApi';
import { PlatformLayout } from './components/layout/PlatformLayout';

// 9 Core Pages + Dedicated Detail & Profile Pages
import { PlatformDashboard } from './pages/PlatformDashboard';
import { OrganizationManagement } from './pages/OrganizationManagement';
import { OrganizationDetailPage } from './pages/OrganizationDetailPage';
import { UserManagement } from './pages/UserManagement';
import { UserProfilePage } from './pages/UserProfilePage';
import { CourseOversight } from './pages/CourseOversight';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { SubscriptionManagement } from './pages/SubscriptionManagement';
import { AnalyticsReports } from './pages/AnalyticsReports';
import { AuditLogs } from './pages/AuditLogs';
import { NotificationsPage } from './pages/NotificationsPage';
import { PlatformSettings } from './pages/PlatformSettings';
import { RolesPermissions } from './pages/RolesPermissions';
import { SecurityMonitoring } from './pages/SecurityMonitoring';
import { AdminProfilePage } from './pages/AdminProfilePage';

export { PLATFORM_ADMIN_PATHS, PLATFORM_NAV_ITEMS } from './constants/navigationItems';

export function PlatformAdminModule() {
  const navigate = useNavigate();
  const auth = useAuth();
  const themeState = usePlatformTheme();
  const [toasts, setToasts] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    platformAdminApi.listNotifications({ unreadOnly: true }).then((res) => {
      if (res.success) {
        setUnreadNotifications(res.data?.unreadCount || 0);
      }
    });
  }, []);

  const handleSignOut = () => {
    if (auth?.logout) auth.logout();
    navigate('/login', { replace: true });
  };

  const adminUser = auth?.user || {
    id: 'usr-pa-001',
    firstName: 'Aarav',
    lastName: 'Mehta',
    email: 'admin@tetravate.com',
    role: 'PLATFORM_ADMIN',
  };

  return (
    <Routes>
      <Route
        element={
          <PlatformLayout
            themeMode={themeState.themeMode}
            resolvedTheme={themeState.resolvedTheme}
            onSetThemeMode={themeState.setThemeMode}
            unreadNotifications={unreadNotifications}
            adminUser={adminUser}
            onSignOut={handleSignOut}
            toasts={toasts}
            onDismissToast={dismissToast}
          />
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PlatformDashboard showToast={showToast} />} />
        <Route path="organizations" element={<OrganizationManagement showToast={showToast} />} />
        <Route path="organizations/:id" element={<OrganizationDetailPage showToast={showToast} />} />
        <Route path="users" element={<UserManagement showToast={showToast} />} />
        <Route path="users/:id" element={<UserProfilePage showToast={showToast} />} />
        <Route path="courses" element={<CourseOversight showToast={showToast} />} />
        <Route path="courses/:id" element={<CourseDetailPage showToast={showToast} />} />
        <Route path="subscriptions" element={<SubscriptionManagement showToast={showToast} />} />
        <Route path="analytics" element={<AnalyticsReports showToast={showToast} />} />
        <Route path="audit-logs" element={<AuditLogs showToast={showToast} />} />
        <Route
          path="notifications"
          element={
            <NotificationsPage
              showToast={showToast}
              onUnreadCountChange={setUnreadNotifications}
            />
          }
        />
        <Route
          path="settings"
          element={
            <PlatformSettings
              showToast={showToast}
              themeMode={themeState.themeMode}
              onSetThemeMode={themeState.setThemeMode}
            />
          }
        />
        <Route
          path="roles"
          element={<RolesPermissions showToast={showToast} />}
        />
        <Route
          path="security"
          element={<SecurityMonitoring showToast={showToast} />}
        />
        <Route
          path="profile"
          element={<AdminProfilePage adminUser={adminUser} showToast={showToast} />}
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}

export default PlatformAdminModule;
