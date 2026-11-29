import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { LoadingState } from './States';

function AccessDenied() {
  const { user, logout } = useAuth();

  return (
    <div className="lr-standalone">
      <div className="lr-state lr-state--error lr-access-denied" role="alert">
        <span className="lr-state__icon">
          <ShieldAlert size={24} />
        </span>
        <div className="lr-state__body">
          <h1 className="lr-state__title">Learner access only</h1>
          <p className="lr-state__text">
            The learner portal is available to accounts with the Learner role. You are signed in
            {user?.role ? ' as ' + user.role.replaceAll('_', ' ').toLowerCase() : ''}.
          </p>
          <div className="lr-state__actions">
            <Link className="lr-btn lr-btn--secondary" to="/">Go to platform home</Link>
            <button
              type="button"
              className="lr-btn lr-btn--primary"
              onClick={() => {
                logout();
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RequireLearner({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="lr-standalone">
        <LoadingState label="Preparing your learning space" rows={4} />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (user.role !== 'LEARNER') {
    return <AccessDenied />;
  }

  return children;
}
