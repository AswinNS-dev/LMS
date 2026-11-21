import React from 'react';
import { MainLayout } from './layouts/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { useApiHealth } from './hooks/useApiHealth';

export const App: React.FC = () => {
  const { health, loading, error } = useApiHealth();

  return (
    <MainLayout health={health} loading={loading} error={error}>
      <DashboardPage />
    </MainLayout>
  );
};

export default App;
