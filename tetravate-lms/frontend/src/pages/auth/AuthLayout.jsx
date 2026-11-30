import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Layers, ShieldCheck, Building2, Sparkles, Sun, Moon, ArrowLeft } from 'lucide-react';
import './auth.css';

export function AuthLayout({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('tetravate_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tetravate_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <div className="tv-auth-shell" data-theme={theme}>
      {/* Left Brand Panel */}
      <aside className="tv-auth-brand-panel">
        <div className="tv-auth-brand-top">
          <div className="tv-auth-logo-mark">
            <Layers size={20} />
          </div>
          <div>
            <div className="tv-auth-brand-name">TETRAVATE LMS</div>
            <div className="tv-auth-brand-tag">Enterprise Multi-Tenant Learning</div>
          </div>
        </div>

        <div className="tv-auth-hero">
          <h1>Unified learning operations for modern organizations.</h1>
          <p>
            Manage courses, instructors, cohorts, and learner analytics from a single isolated tenant workspace.
          </p>

          <div className="tv-auth-highlights">
            <div className="tv-auth-highlight-item">
              <div className="tv-auth-highlight-dot"><Building2 size={14} /></div>
              <span>Dedicated tenant isolation with organization-level RBAC</span>
            </div>
            <div className="tv-auth-highlight-item">
              <div className="tv-auth-highlight-dot"><ShieldCheck size={14} /></div>
              <span>Role-based access for Admins, Instructors, and Learners</span>
            </div>
            <div className="tv-auth-highlight-item">
              <div className="tv-auth-highlight-dot"><Sparkles size={14} /></div>
              <span>Real-time progress tracking, assessments, and reporting</span>
            </div>
          </div>
        </div>

        <div className="tv-auth-brand-footer">
          © {new Date().getFullYear()} TETRAVATE LMS • Enterprise Edition
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="tv-auth-form-panel">
        <div className="tv-auth-topbar">
          <Link to="/" className="tv-auth-back-link">
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <button
            type="button"
            className="tv-auth-theme-btn"
            onClick={toggleTheme}
            aria-label="Toggle light or dark mode"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        <div className="tv-auth-center">
          <div className="tv-auth-card">{children}</div>
        </div>
      </main>
    </div>
  );
}
