import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { useApiHealth } from './hooks/useApiHealth';
import { AuthProvider } from './hooks/useAuth';

export function App() {
  const { health, loading, error } = useApiHealth();

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes health={health} loading={loading} error={error} />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
