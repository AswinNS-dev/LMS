import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Calendar, KeyRound, CheckCircle, PauseCircle } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { PLATFORM_ADMIN_PATHS } from '../constants/navigationItems';
import { StatusBadge } from '../components/common/StatusBadge';
import { ResetPasswordModal } from '../components/users/ResetPasswordModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function UserProfilePage({ showToast }) {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    const res = await platformAdminApi.getUserDetail(id);
    if (res.success) setDetail(res.data);
    else showToast(res.message || 'User not found', 'error');
    setLoading(false);
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  if (loading) return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Loading user profile...</div>;
  if (!detail?.user) return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>User not found.</div>;

  const { user, organization, courses = [], activity = [] } = detail;

  const handlePasswordReset = async (pw) => {
    setSubmitting(true);
    const res = await platformAdminApi.resetUserPassword(user.id, pw);
    setSubmitting(false);
    if (res.success) {
      showToast('Password reset completed', 'success');
      setResetOpen(false);
      loadDetail();
    } else {
      showToast(res.message || 'Failed to reset password', 'error');
    }
  };

  const handleStatusConfirm = async () => {
    setSubmitting(true);
    const res = await platformAdminApi.updateUserStatus(user.id, confirmStatus);
    setSubmitting(false);
    if (res.success) {
      showToast(`User status changed to ${confirmStatus}`, 'success');
      setConfirmStatus(null);
      loadDetail();
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to={PLATFORM_ADMIN_PATHS.USERS} className="pa-btn pa-btn-ghost pa-btn-sm">
          <ArrowLeft size={14} /> Back to User Management
        </Link>
      </div>

      <div className="pa-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--pa-primary-soft)', color: 'var(--pa-primary)', fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {user.firstName?.[0]}{user.lastName?.[0]}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 className="pa-page-title" style={{ margin: 0 }}>{user.firstName} {user.lastName}</h1>
                <StatusBadge value={user.role} />
                <StatusBadge value={user.status} />
              </div>
              <div style={{ fontSize: 13, color: 'var(--pa-text-muted)', marginTop: 4 }}>
                <span className="pa-mono">{user.id}</span> • {user.email}
              </div>
            </div>
          </div>

          <div className="pa-page-actions">
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setResetOpen(true)}>
              <KeyRound size={15} /> Reset Password
            </button>
            {user.status !== 'ACTIVE' ? (
              <button type="button" className="pa-btn pa-btn-primary" onClick={() => setConfirmStatus('ACTIVE')}>
                <CheckCircle size={15} /> Activate
              </button>
            ) : (
              <button type="button" className="pa-btn pa-btn-danger" onClick={() => setConfirmStatus('SUSPENDED')}>
                <PauseCircle size={15} /> Suspend
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="pa-grid-2">
        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Profile & Organization</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={15} style={{ color: 'var(--pa-text-muted)' }} /> {user.email}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={15} style={{ color: 'var(--pa-text-muted)' }} /> {user.phone || 'Not provided'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={15} style={{ color: 'var(--pa-text-muted)' }} />
              {organization ? (
                <Link to={`/platform-admin/organizations/${organization.id}`} style={{ color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
                  {organization.name}
                </Link>
              ) : 'Global Platform'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Calendar size={15} style={{ color: 'var(--pa-text-muted)' }} /> Created {new Date(user.createdAt).toLocaleDateString()}</div>
          </div>
        </div>

        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Related Courses</h3>
          {courses.length === 0 ? (
            <p style={{ color: 'var(--pa-text-muted)', margin: 0 }}>No related courses.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {courses.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, background: 'var(--pa-subtle)' }}>
                  <Link to={`/platform-admin/courses/${c.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>{c.title}</Link>
                  <StatusBadge value={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pa-card">
        <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Recent Activity</h3>
        {activity.length === 0 ? (
          <p style={{ color: 'var(--pa-text-muted)', margin: 0 }}>No recent audit events for this user.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activity.map((a) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--pa-border)' }}>
                <span>{a.description}</span>
                <span style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{new Date(a.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ResetPasswordModal open={resetOpen} user={user} submitting={submitting} onClose={() => setResetOpen(false)} onSubmit={handlePasswordReset} />
      <ConfirmDialog
        open={Boolean(confirmStatus)}
        title="Confirm Account Status Change"
        message={`Set ${user.firstName} ${user.lastName} status to ${confirmStatus}?`}
        confirmLabel={`Set ${confirmStatus}`}
        variant={confirmStatus === 'ACTIVE' ? 'primary' : 'danger'}
        loading={submitting}
        onConfirm={handleStatusConfirm}
        onCancel={() => setConfirmStatus(null)}
      />
    </div>
  );
}
