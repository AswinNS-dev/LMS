import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { OrganizationSidebar } from './OrganizationSidebar';
import { OrganizationHeader } from './OrganizationHeader';
import { PaletteDrawer } from './PaletteDrawer';
import { Toast } from '../common/Toast';

export const OrganizationLayout = ({
  children,
  theme,
  onToggleTheme,
  tenant,
  adminProfile,
  badgeCounts,
  toast,
  onHideToast,
  onQuickSearch,
  onCopyHex,
  onSignOut,
}) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  return (
    <div className="org-module-root" data-theme={theme || 'light'}>
      <div className="org-app-shell">
        {/* Left Vertical Navigation Rail (260px) */}
        <OrganizationSidebar
          isMobileOpen={isMobileSidebarOpen}
          onMobileClose={() => setIsMobileSidebarOpen(false)}
          badgeCounts={badgeCounts}
          tenant={tenant}
          onSignOut={onSignOut}
        />

        {/* Main Content Area */}
        <div className="org-main-wrapper">
          {/* Top Header */}
          <OrganizationHeader
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
            onTogglePaletteDrawer={() => setIsPaletteOpen(prev => !prev)}
            theme={theme}
            onToggleTheme={onToggleTheme}
            tenant={tenant}
            adminProfile={adminProfile}
            onQuickSearch={onQuickSearch}
            onSignOut={onSignOut}
          />

          {/* Page Workspace Outlet */}
          <main className="org-main-content custom-scroll">
            {children || <Outlet />}
          </main>
        </div>

        {/* Palette Token Spec Drawer */}
        <PaletteDrawer
          isOpen={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
          onCopyHex={onCopyHex}
        />

        {/* Floating Toast Notification */}
        <Toast toast={toast} onClose={onHideToast} />
      </div>
    </div>
  );
};

export default OrganizationLayout;
