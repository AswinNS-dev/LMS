import React from 'react';
import { Layers, Server, Wifi, WifiOff } from 'lucide-react';
import { HealthCheckData } from '../types';

interface NavbarProps {
  health: HealthCheckData | null;
  loading: boolean;
  error: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({ health, loading, error }) => {
  const isConnected = !loading && !error && health?.status === 'healthy';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <Layers size={20} />
          </div>
          <div className="brand-text">
            <h1>TETRAVATE LMS</h1>
            <span>Foundation v1.0 • Multi-Tenant</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <Server size={16} />
            <span>Node.js / Express</span>
          </div>

          <div className={`badge ${loading ? 'badge-warning' : isConnected ? 'badge-success' : 'badge-error'}`}>
            <span className="pulse-dot"></span>
            {loading ? (
              <span>Checking API...</span>
            ) : isConnected ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Wifi size={14} /> Backend Connected (Port {health?.services.api.port})
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <WifiOff size={14} /> Backend Disconnected
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
