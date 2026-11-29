import React from 'react';
import { Navbar } from '../components/Navbar';

export function MainLayout({ children, health, loading, error }) {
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
            React Frontend • Express.js REST API • PostgreSQL (pg)
          </p>
        </div>
      </footer>
    </div>
  );
}
