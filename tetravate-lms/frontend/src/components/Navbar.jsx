import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Layers, LogIn, LogOut, Sun, Moon, ArrowRight, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ROLE_PORTAL_LINKS = {
  PLATFORM_ADMIN: { to: '/platform-admin/dashboard', label: 'Platform Admin' },
  ORG_ADMIN: { to: '/organization/dashboard', label: 'My Organization' },
  INSTRUCTOR: { to: '/instructor', label: 'Instructor Workspace' },
  LEARNER: { to: '/learner/dashboard', label: 'My Learning' },
};

export function Navbar() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(() => localStorage.getItem('tetravate_theme') || 'light');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tetravate_theme', theme);
  }, [theme]);

  const rolePortal = user ? ROLE_PORTAL_LINKS[user.role] : null;
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <header className="navbar">
      <div className="container">
        <div className="navbar-inner">
          <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
            <div className="brand-icon">
              <Layers size={20} />
            </div>
            <div className="brand-text">
              <h1>TETRAVATE LMS</h1>
              <span>Enterprise Learning Platform</span>
            </div>
          </Link>

          {rolePortal && (
            <nav className="nav-links">
              <NavLink to={rolePortal.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {rolePortal.label}
              </NavLink>
            </nav>
          )}

          <div className="nav-desktop-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.65rem' }}
              aria-label="Toggle light or dark mode"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {user ? (
              <>
                {rolePortal && (
                  <Link to={rolePortal.to} className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}>
                    <span>Workspace</span>
                    <ArrowRight size={14} />
                  </Link>
                )}
                <button onClick={logout} className="btn btn-secondary" style={{ fontSize: '0.82rem', padding: '0.45rem 0.8rem' }}>
                  <LogOut size={14} />
                  Sign Out
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary" style={{ fontSize: '0.84rem', padding: '0.48rem 1rem' }}>
                <LogIn size={15} />
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            className="nav-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="nav-mobile-drawer">
            {rolePortal && (
              <NavLink
                to={rolePortal.to}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {rolePortal.label}
              </NavLink>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={toggleTheme} className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>

              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="btn btn-secondary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="btn btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setMobileOpen(false)}
                >
                  <LogIn size={15} />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
