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

  // The learner portal owns its full-page layout (sidebar + header).
  if (isLearnerArea) {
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
