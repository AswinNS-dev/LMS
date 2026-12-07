import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { PlatformSidebar } from './PlatformSidebar';
import { PlatformHeader } from './PlatformHeader';
import { ToastContainer } from '../common/ToastContainer';

export function PlatformLayout({
  themeMode,
  resolvedTheme,
  onSetThemeMode,
  unreadNotifications,
  adminUser,
  onSignOut,
  toasts,
  onDismissToast,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleLightDark = () => {
    onSetThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="pa-app" data-theme={resolvedTheme}>
      <PlatformSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadNotifications={unreadNotifications}
        resolvedTheme={resolvedTheme}
        onToggleTheme={toggleLightDark}
        adminUser={adminUser}
      />

      <div className={`pa-main-wrapper ${collapsed ? 'collapsed' : ''}`}>
        <PlatformHeader
          themeMode={themeMode}
          resolvedTheme={resolvedTheme}
          onSetThemeMode={onSetThemeMode}
          onOpenMobileMenu={() => setMobileOpen(true)}
          unreadNotifications={unreadNotifications}
          adminUser={adminUser}
          onSignOut={onSignOut}
        />
        <main className="pa-content">
          <Outlet />
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={onDismissToast} />
    </div>
  );
}
