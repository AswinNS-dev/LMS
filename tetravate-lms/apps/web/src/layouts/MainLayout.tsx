import React from 'react';
import { Navbar } from '../components/Navbar';
import { HealthCheckData } from '../types';

interface MainLayoutProps {
  children: React.ReactNode;
  health: HealthCheckData | null;
  loading: boolean;
  error: string | null;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  health,
  loading,
  error,
}) => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar health={health} loading={loading} error={error} />
      <main style={{ flex: 1, padding: '2rem 0' }}>
        <div className="container">{children}</div>
      </main>
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} TETRAVATE LMS • Version 1.0 Foundation Architecture</p>
          <p style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            React 18 Frontend • Node.js Express Backend • TypeScript Monorepo
          </p>
        </div>
      </footer>
    </div>
  );
};
