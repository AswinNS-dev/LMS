import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';

export function OrganizationsPage() {
  const { user, organization } = useAuth();
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    if (['PLATFORM_ADMIN', 'ORG_ADMIN'].includes(user.role)) {
      apiService.getOrganizationMembers().then((res) => {
        if (res.success && res.data) {
          setMembers(res.data.users);
        } else {
          setError(res.message || 'Unable to load members');
        }
      });
    }
  }, [user]);

  if (!user) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
        <Building2 size={32} color="#818cf8" style={{ margin: '0 auto 0.75rem' }} />
        <h2 style={{ fontSize: '1.35rem', fontWeight: 600, marginBottom: '0.5rem' }}>
          Multi-Tenant Organization Workspace
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Sign in to view your organization profile, tenant isolation details, and members.
        </p>
        <Link to="/login" className="btn btn-primary">
          Sign In to Continue
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: '0.25rem' }}>
            Organization & Tenant Isolation
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            All users, courses, and enrollments are strictly scoped to your organization ID.
          </p>
        </div>
        <Link to="/organization/dashboard" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <Building2 size={16} />
          Launch Org Admin Portal &rarr;
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <Building2 size={20} color="#818cf8" />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>
            {organization?.name || 'Your Organization'}
          </h3>
          <span className="badge badge-success">Active Tenant</span>
        </div>
        <div className="grid-3" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <div>
            <strong>Slug:</strong> <code>{organization?.slug}</code>
          </div>
          <div>
            <strong>Your Role:</strong> <span className="badge badge-info">{user.role}</span>
          </div>
          <div>
            <strong>Signed in as:</strong> {user.firstName} {user.lastName} ({user.email})
          </div>
        </div>
      </div>

      {['PLATFORM_ADMIN', 'ORG_ADMIN'].includes(user.role) && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Users size={18} color="#34d399" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Organization Members</h3>
          </div>
          {error && <p style={{ color: '#f87171', fontSize: '0.85rem' }}>{error}</p>}
          {members.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No members found.</p>
          ) : (
            <div className="grid-3">
              {members.map((member) => (
                <div key={member.id} className="card" style={{ padding: '1rem' }}>
                  <div style={{ fontWeight: 600 }}>
                    {member.firstName} {member.lastName}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    {member.email}
                  </div>
                  <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
