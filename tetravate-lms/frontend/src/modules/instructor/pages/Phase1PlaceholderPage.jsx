import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function Phase1PlaceholderPage({ title, phase, description, showDiagnostics = false }) {
  const [health, setHealth] = useState(null);
  const [context, setContext] = useState(null);

  useEffect(() => {
    if (!showDiagnostics) return;

    let active = true;
    Promise.all([instructorApi.getHealth(), instructorApi.getContext()]).then(
      ([healthRes, contextRes]) => {
        if (!active) return;
        setHealth(healthRes);
        setContext(contextRes);
      }
    );

    return () => {
      active = false;
    };
  }, [showDiagnostics]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>{title}</h2>
          <span className="inst-badge inst-badge-info">{phase}</span>
        </div>
        <p style={{ color: 'var(--color-text-body)', fontSize: '14px' }}>{description}</p>
      </div>

      {showDiagnostics && (
        <div className="inst-card">
          <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>
            Phase 1 Foundation Status
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '0.9rem', borderRadius: '8px', backgroundColor: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}>
                Module Health (<span className="inst-mono-id">/api/v1/instructor/health</span>)
              </div>
              {health ? (
                <div className={`inst-badge ${health.success ? 'inst-badge-success' : 'inst-badge-error'}`}>
                  {health.success ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {health.success ? 'Healthy' : health.message}
                </div>
              ) : (
                <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Checking...</span>
              )}
            </div>

            <div style={{ padding: '0.9rem', borderRadius: '8px', backgroundColor: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}>
                Verified Context (<span className="inst-mono-id">/api/v1/instructor/context</span>)
              </div>
              {context ? (
                <div className={`inst-badge ${context.success ? 'inst-badge-success' : 'inst-badge-error'}`}>
                  {context.success ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {context.success ? `Verified (${context.data?.instructor?.role})` : context.message}
                </div>
              ) : (
                <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Checking...</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
