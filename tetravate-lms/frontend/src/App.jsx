import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { AppRoutes } from './routes/AppRoutes';
import { useApiHealth } from './hooks/useApiHealth';
import { AuthProvider } from './hooks/useAuth';

function AppShell({ health, loading, error }) {
  const location = useLocation();
  const isLearnerArea =
    location.pathname === '/learner' || location.pathname.startsWith('/learner/');
  const isOrgArea =
    location.pathname === '/organization' || location.pathname.startsWith('/organization/');
  const isInstructorArea =
    location.pathname === '/instructor' || location.pathname.startsWith('/instructor/');

  // Dedicated module workspaces own their full-page layout (sidebar + header).
  if (isLearnerArea || isOrgArea || isInstructorArea) {
    return <AppRoutes />;
  }

  return (
    <MainLayout health={health} loading={loading} error={error}>
      <AppRoutes />
    </MainLayout>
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
