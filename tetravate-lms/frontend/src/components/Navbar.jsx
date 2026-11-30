import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Layers, Wifi, WifiOff, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Navbar({ health, loading, error }) {
  const { user, logout } = useAuth();
  const isConnected = !loading && !error && health?.status === 'healthy';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <div className="brand-icon">
            <Layers size={20} />
          </div>
          <div className="brand-text">
            <h1>TETRAVATE LMS</h1>
            <span>Foundation v1.0 • Multi-Tenant</span>
          </div>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Dashboard
          </NavLink>
          <NavLink to="/courses" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Courses
          </NavLink>
          <NavLink to="/organizations" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Organization
          </NavLink>
          <NavLink to="/organization/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Org Admin
          </NavLink>
          <NavLink to="/platform-admin/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Platform Admin
          </NavLink>
          {user?.role === 'INSTRUCTOR' && (
            <NavLink to="/instructor" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Instructor Workspace
            </NavLink>
          )}
          {user?.role === 'LEARNER' && (
            <NavLink to="/learner/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Learner Portal
            </NavLink>
          )}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className={`badge ${loading ? 'badge-warning' : isConnected ? 'badge-success' : 'badge-error'}`}>
            <span className="pulse-dot"></span>
            {loading ? (
              <span>Checking API...</span>
            ) : isConnected ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Wifi size={14} /> Connected (:{health?.services?.api?.port})
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <WifiOff size={14} /> Disconnected
              </span>
            )}
          </div>

          {user ? (
            <button onClick={logout} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>
              <LogOut size={14} />
              Sign Out ({user.firstName})
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>
              <LogIn size={14} />
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
