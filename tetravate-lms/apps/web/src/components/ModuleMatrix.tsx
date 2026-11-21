import React from 'react';
import { LMS_MODULES } from '../modules';

export const ModuleMatrix: React.FC = () => {
  return (
    <div style={{ marginBottom: '2.5rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>TETRAVATE LMS 15 Planned Core Modules</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          Mapping to the Version 1.0 Foundation and roadmap architecture:
        </p>
      </div>

      <div className="grid-3">
        {LMS_MODULES.map((mod) => (
          <div
            key={mod.code}
            className="card"
            style={{
              padding: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#818cf8', fontSize: '0.85rem' }}>
                  {mod.code}
                </span>
                <span
                  className={`badge ${
                    mod.status === 'Ready'
                      ? 'badge-success'
                      : mod.status === 'In Progress'
                      ? 'badge-warning'
                      : 'badge-info'
                  }`}
                  style={{ fontSize: '0.675rem' }}
                >
                  {mod.status}
                </span>
              </div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.25rem' }}>{mod.name}</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', lineHeight: 1.4 }}>{mod.description}</p>
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              Category: {mod.category}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
