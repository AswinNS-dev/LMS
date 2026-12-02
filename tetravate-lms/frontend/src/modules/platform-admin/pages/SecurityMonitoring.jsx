import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Lock, AlertTriangle, Clock, UserCheck, Ban } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function SecurityMonitoring({ showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmUser, setConfirmUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSecurity = async () => {
    setLoading(true);
    const res = await platformAdminApi.getSecurityOverview();
    if (res.success) setData(res.data);
    else showToast(res.message || 'Failed to load security overview', 'error');
    setLoading(false);
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  const handleReactivate = async () => {
    if (!confirmUser) return;
    setSubmitting(true);
    const res = await platformAdminApi.updateUserStatus(confirmUser.id, 'ACTIVE');
    setSubmitting(false);
    setConfirmUser(null);
    if (res.success) {
      showToast(`Reactivated ${confirmUser.email}`, 'success');
      loadSecurity();
    } else {
      showToast(res.message || 'Failed to reactivate user', 'error');
    }
  };

  if (loading || !data) {
    return <div className="pa-skeleton" style={{ height: 320 }} />;
  }

  const { metrics, events = [], suspendedUsers = [] } = data;

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Security Monitoring</h1>
          <p className="pa-page-subtitle">
            Monitor authentication policies, administrative security events, and suspended or locked accounts.
          </p>
        </div>
      </div>

      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <div className="pa-kpi-top">
            <span className="pa-kpi-label">Security Events</span>
            <div className="pa-kpi-icon" style={{ background: 'var(--pa-primary-soft)', color: 'var(--pa-primary)' }}>
              <ShieldAlert size={16} />
            </div>
          </div>
          <div className="pa-kpi-value">{metrics.totalSecurityEvents}</div>
        </div>
        <div className="pa-kpi-card">
          <div className="pa-kpi-top">
            <span className="pa-kpi-label">Warnings & Failures</span>
            <div className="pa-kpi-icon" style={{ background: 'var(--pa-warning-soft)', color: 'var(--pa-warning)' }}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-warning)' }}>{metrics.warningOrFailureEvents}</div>
        </div>
        <div className="pa-kpi-card">
          <div className="pa-kpi-top">
            <span className="pa-kpi-label">Suspended / Inactive</span>
            <div className="pa-kpi-icon" style={{ background: 'var(--pa-error-soft)', color: 'var(--pa-error)' }}>
              <Ban size={16} />
            </div>
          </div>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-error)' }}>{metrics.suspendedAccounts}</div>
        </div>
        <div className="pa-kpi-card">
          <div className="pa-kpi-top">
            <span className="pa-kpi-label">Admin MFA & Session</span>
            <div className="pa-kpi-icon" style={{ background: 'var(--pa-success-soft)', color: 'var(--pa-success)' }}>
              <Lock size={16} />
            </div>
          </div>
          <div className="pa-kpi-value" style={{ fontSize: 18 }}>
            {metrics.mfaEnforced ? 'MFA Enforced' : 'MFA Optional'} • {metrics.sessionTimeoutMinutes}m
          </div>
        </div>
      </div>

      <div className="pa-grid-2">
        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Recent Security & Access Events</h3>
            <Link to="/platform-admin/audit-logs" className="pa-btn pa-btn-secondary pa-btn-sm">
              Full Audit Log
            </Link>
          </div>
          {events.length === 0 ? (
            <p style={{ color: 'var(--pa-text-muted)', margin: 0 }}>No security events recorded.</p>
          ) : (
            <div className="pa-timeline">
              {events.map((ev) => (
                <div key={ev.id} className="pa-timeline-item">
                  <div className="pa-timeline-node">
                    <ShieldAlert size={15} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--pa-text-primary)' }}>{ev.description}</div>
                    <div style={{ fontSize: 12, color: 'var(--pa-text-muted)', marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span>{ev.actorName}</span>
                      <span>•</span>
                      <span className="pa-mono">{ev.ipAddress || '—'}</span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Clock size={11} /> {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <StatusBadge value={ev.result} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Restricted & Suspended Accounts</h3>
            <Link to="/platform-admin/users" className="pa-btn pa-btn-secondary pa-btn-sm">
              Manage Users
            </Link>
          </div>
          {suspendedUsers.length === 0 ? (
            <p style={{ color: 'var(--pa-text-muted)', margin: 0 }}>No suspended or inactive user accounts.</p>
          ) : (
            <div className="pa-table-wrap">
              <table className="pa-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {suspendedUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <Link to={`/platform-admin/users/${u.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                          {u.firstName} {u.lastName}
                        </Link>
                        <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{u.email}</div>
                      </td>
                      <td><StatusBadge value={u.role} /></td>
                      <td><StatusBadge value={u.status} /></td>
                      <td>
                        <button
                          type="button"
                          className="pa-btn pa-btn-secondary pa-btn-sm"
                          onClick={() => setConfirmUser(u)}
                        >
                          <UserCheck size={13} /> Reactivate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmUser)}
        title="Reactivate User Account"
        message={`Restore active access for ${confirmUser?.email}?`}
        confirmLabel="Reactivate"
        variant="primary"
        loading={submitting}
        onConfirm={handleReactivate}
        onCancel={() => setConfirmUser(null)}
      />
    </div>
  );
}
