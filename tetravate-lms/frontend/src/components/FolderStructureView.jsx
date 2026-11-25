import React from 'react';
import { Layers } from 'lucide-react';

export function FolderStructureView() {
  return (
    <div className="card" style={{ marginBottom: '2.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <Layers size={18} color="#818cf8" />
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>TETRAVATE LMS Architecture & Folder Hierarchy</h3>
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
        Simple, maintainable client-server architecture using React + Vite, Express.js, and PostgreSQL (pg):
      </p>

      <div
        style={{
          background: '#090d16',
          border: '1px solid var(--border-subtle)',
          borderRadius: '0.625rem',
          padding: '1.25rem',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.8rem',
          color: '#cbd5e1',
          lineHeight: '1.6',
        }}
      >
        <div><span style={{ color: '#818cf8', fontWeight: 600 }}>tetravate-lms/</span></div>
        <div>│</div>
        <div>├── <span style={{ color: '#a78bfa' }}>frontend/</span> <span style={{ color: '#64748b' }}>[React + JavaScript + Vite + React Router]</span></div>
        <div>│   ├── <span style={{ color: '#94a3b8' }}>public/</span></div>
        <div>│   ├── <span style={{ color: '#94a3b8' }}>src/</span></div>
        <div>│   │   ├── <span style={{ color: '#34d399' }}>assets/</span>, <span style={{ color: '#34d399' }}>components/</span>, <span style={{ color: '#34d399' }}>layouts/</span>, <span style={{ color: '#34d399' }}>pages/</span></div>
        <div>│   │   ├── <span style={{ color: '#34d399' }}>modules/</span>, <span style={{ color: '#34d399' }}>routes/</span>, <span style={{ color: '#34d399' }}>services/</span>, <span style={{ color: '#34d399' }}>hooks/</span>, <span style={{ color: '#34d399' }}>styles/</span></div>
        <div>│   ├── package.json, vite.config.js</div>
        <div>│</div>
        <div>├── <span style={{ color: '#a78bfa' }}>backend/</span> <span style={{ color: '#64748b' }}>[Node.js + Express.js + JavaScript + pg]</span></div>
        <div>│   ├── <span style={{ color: '#38bdf8' }}>config/</span>, <span style={{ color: '#38bdf8' }}>controllers/</span>, <span style={{ color: '#38bdf8' }}>routes/</span>, <span style={{ color: '#38bdf8' }}>middleware/</span></div>
        <div>│   ├── <span style={{ color: '#38bdf8' }}>models/</span>, <span style={{ color: '#38bdf8' }}>services/</span>, <span style={{ color: '#38bdf8' }}>utils/</span></div>
        <div>│   ├── server.js, package.json, .env</div>
        <div>│</div>
        <div>├── <span style={{ color: '#f472b6' }}>database/</span></div>
        <div>│   └── <span style={{ color: '#f472b6' }}>schema/</span> <span style={{ color: '#64748b' }}>[PostgreSQL SQL schema & seed files]</span></div>
        <div>│</div>
        <div>├── <span style={{ color: '#94a3b8' }}>docs/</span> <span style={{ color: '#64748b' }}>[Architecture & API Documentation]</span></div>
        <div>└── .gitignore, package.json, README.md</div>
      </div>
    </div>
  );
}
