import React from 'react';
import { Navbar } from '../components/Navbar';

export function MainLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1, padding: '2rem 0' }}>
        <div className="container">{children}</div>
      </main>
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} TETRAVATE LMS • Enterprise Multi-Tenant Learning Platform</p>
        </div>
      </footer>
    </div>
  );
}
