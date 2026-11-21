import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, Terminal, Database, Server, Clock } from 'lucide-react';
import { HealthCheckData } from '../types';
import { apiService } from '../services/api';

interface ConnectionBannerProps {
  health: HealthCheckData | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  lastChecked: Date | null;
}

export const ConnectionBanner: React.FC<ConnectionBannerProps> = ({
  health,
  loading,
  error,
  onRefresh,
  lastChecked,
}) => {
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const isConnected = !loading && !error && health?.status === 'healthy';

  return (
    <div
      className="card"
      style={{
        background: isConnected
          ? 'linear-gradient(180deg, rgba(16, 185, 129, 0.08) 0%, rgba(21, 29, 46, 0.95) 100%)'
          : 'linear-gradient(180deg, rgba(239, 68, 68, 0.08) 0%, rgba(21, 29, 46, 0.95) 100%)',
        border: `1px solid ${isConnected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
        marginBottom: '2rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            {isConnected ? (
              <CheckCircle2 size={24} color="#10b981" />
            ) : (
              <AlertTriangle size={24} color="#ef4444" />
            )}
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
              {isConnected
                ? 'Frontend & Backend Connection Established'
                : 'Backend API Not Reachable'}
            </h2>
            <span className={`badge ${isConnected ? 'badge-success' : 'badge-error'}`}>
              {isConnected ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem', maxWidth: '680px' }}>
            {isConnected
              ? `Connected to TETRAVATE Express backend via ${apiService.getBaseUrl()}. Environment: ${health?.environment.toUpperCase()}, Uptime: ${health?.uptime}s.`
              : `The React frontend is running, but the Node.js backend server is not responding at ${apiService.getBaseUrl()}. Please ensure the API server is started with npm run dev.`}
          </p>

          {lastChecked && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              <Clock size={13} />
              <span>Last checked: {lastChecked.toLocaleTimeString()}</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="btn btn-secondary"
            style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
          >
            <Terminal size={14} />
            {showDetails ? 'Hide JSON' : 'Inspect Response'}
          </button>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="btn btn-primary"
            style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
          >
            <RefreshCw size={14} className={loading ? 'pulse-dot' : ''} />
            {loading ? 'Checking...' : 'Test Connection'}
          </button>
        </div>
      </div>

      {isConnected && (
        <div
          className="grid-3"
          style={{
            marginTop: '1.5rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(99, 102, 241, 0.1)', color: '#818cf8' }}>
              <Server size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>API Status & Port</div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                Port {health?.services.api.port} • v{health?.services.api.version}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', color: '#34d399' }}>
              <Database size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Database Adapter</div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                {health?.services.database.provider}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(245, 158, 11, 0.1)', color: '#fbbf24' }}>
              <Terminal size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Node.js Runtime</div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                {health?.system?.nodeVersion || 'v20+'} ({health?.system?.platform})
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetails && (
        <div style={{ marginTop: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem', fontWeight: 500 }}>
            Live API Response from GET {apiService.getBaseUrl()}/health:
          </div>
          <pre
            style={{
              background: '#090d16',
              border: '1px solid var(--border-subtle)',
              borderRadius: '0.5rem',
              padding: '1rem',
              fontSize: '0.8rem',
              color: '#38bdf8',
              overflowX: 'auto',
            }}
          >
            {JSON.stringify(health || { error }, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
