import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Database } from 'lucide-react';
import { MainLayout } from './layouts/MainLayout';
import { AppRoutes } from './routes/AppRoutes';
import { useApiHealth } from './hooks/useApiHealth';
import { AuthProvider } from './hooks/useAuth';

function OfflineDbIndicator({ health }) {
  const isOfflineDb = health?.services?.database?.offlineDb === true;
  if (!isOfflineDb) return null;

  return (
    <div
      title="Running on local SQLite3 demo database (Supabase/PostgreSQL offline)"
      style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        zIndex: 9999,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '9999px',
        backgroundColor: 'var(--color-warning-soft, #FEF3C7)',
        color: 'var(--color-warning, #D97706)',
        border: '1px solid rgba(217, 119, 6, 0.35)',
        fontSize: '12px',
        fontWeight: 600,
        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
        pointerEvents: 'auto',
      }}
    >
      <Database size={13} />
      <span>Offline DB</span>
    </div>
  );
}

function AppShell({ health, loading, error }) {
  const location = useLocation();
  const isLearnerArea =
    location.pathname === '/learner' || location.pathname.startsWith('/learner/');
  const isOrgArea =
    location.pathname === '/organization' || location.pathname.startsWith('/organization/');
  const isInstructorArea =
    location.pathname === '/instructor' || location.pathname.startsWith('/instructor/');
  const isPlatformAdminArea =
    location.pathname === '/platform-admin' || location.pathname.startsWith('/platform-admin/');
  const isAuthArea =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password';

  return (
    <>
      {isLearnerArea || isOrgArea || isInstructorArea || isPlatformAdminArea || isAuthArea ? (
        <AppRoutes />
      ) : (
        <MainLayout health={health} loading={loading} error={error}>
          <AppRoutes />
        </MainLayout>
      )}
      <OfflineDbIndicator health={health} />
    </>
  );
}

export function App() {
  const { health, loading, error } = useApiHealth();

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell health={health} loading={loading} error={error} />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
