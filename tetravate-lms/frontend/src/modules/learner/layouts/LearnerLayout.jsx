import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { FloatingAiAssistant } from '../components/FloatingAiAssistant';
import { learnerApi } from '../services/learnerApi';
import { useTheme } from '../hooks/useTheme';
import { AccessibilityProvider } from '../utils/accessibility';

const SIDEBAR_KEY = 'tetravate_learner_sidebar';

function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
  } catch {
    return false;
  }
}

export function LearnerLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [unreadCount, setUnreadCount] = useState(0);
  const { theme } = useTheme();
  const isLearningSpace = location.pathname.includes('/learn/');
  const rail = collapsed || isLearningSpace;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Keep the theme scoped to the learner area. The attribute is restored when
  // the learner layout unmounts so other modules never inherit this preference.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute('data-theme');
    root.setAttribute('data-theme', theme);
    return () => {
      if (previous) root.setAttribute('data-theme', previous);
      else root.removeAttribute('data-theme');
    };
  }, [theme]);

  const refreshBadge = useCallback(async () => {
    const response = await learnerApi.getNotifications('unread');
    if (response?.success && response.data) {
      setUnreadCount(response.data.unreadCount || 0);
    }
  }, []);

  useEffect(() => {
    refreshBadge();
    const handler = () => refreshBadge();
    window.addEventListener('learner:notifications-updated', handler);
    return () => window.removeEventListener('learner:notifications-updated', handler);
  }, [refreshBadge]);

  const handleToggleCollapsed = () => {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? 'collapsed' : 'expanded');
      } catch {
        // Ignore storage failures; the rail still toggles for this session.
      }
      return next;
    });
  };

  return (
    <div
      className={'lr-root' + (rail ? ' lr-root--rail' : '') + (isLearningSpace ? ' lr-root--focus' : '')}
      data-theme={theme}
    >
      <a className="lr-skip-link" href="#learner-main">Skip to content</a>
 <AccessibilityProvider />
      <Sidebar
        collapsed={rail}
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
        unreadCount={unreadCount}
      />
      <div className="lr-body">
        <Header onMenuClick={() => setMobileOpen((open) => !open)} unreadCount={unreadCount} />
        <main id="learner-main" className="lr-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      {!isLearningSpace ? (
        <button
          type="button"
          className="lr-sidebar-toggle"
          onClick={handleToggleCollapsed}
          aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
        >
          <span aria-hidden="true">{collapsed ? '›' : '‹'}</span>
        </button>
      ) : null}
      <FloatingAiAssistant />
    </div>
  );
}
