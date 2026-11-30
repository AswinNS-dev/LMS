import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, Mail, Phone, MapPin, Edit3, CheckCircle, PauseCircle } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { PLATFORM_ADMIN_PATHS } from '../constants/navigationItems';
import { StatusBadge } from '../components/common/StatusBadge';
import { OrganizationFormModal } from '../components/organizations/OrganizationFormModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function OrganizationDetailPage({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [plans, setPlans] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    const [res, planRes] = await Promise.all([
      platformAdminApi.getOrganizationDetail(id),
      platformAdminApi.listPlans(),
    ]);
    if (res.success) setDetail(res.data);
    else showToast(res.message || 'Organization not found', 'error');
    if (planRes.success) setPlans(planRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  if (loading) {
    return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Loading organization profile...</div>;
  }

  if (!detail?.organization) {
    return (
      <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>
        <p>Organization not found.</p>
        <button type="button" className="pa-btn pa-btn-primary" onClick={() => navigate(PLATFORM_ADMIN_PATHS.ORGANIZATIONS)}>
          Back to Organizations
        </button>
      </div>
    );
  }

  const { organization: org, users = [], courses = [], subscriptions = [], activity = [] } = detail;

  const handleSaveEdit = async (form) => {
    setSubmitting(true);
    const res = await platformAdminApi.updateOrganization(org.id, form);
    setSubmitting(false);
    if (res.success) {
      showToast('Organization updated successfully', 'success');
      setEditOpen(false);
      loadDetail();
    } else {
      showToast(res.message || 'Update failed', 'error');
    }
  };

  const handleStatusChange = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    const res = await platformAdminApi.updateOrganizationStatus(org.id, confirmAction);
    setSubmitting(false);
    if (res.success) {
      showToast(`Organization status changed to ${confirmAction}`, 'success');
      setConfirmAction(null);
      loadDetail();
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'users', label: `Users (${users.length})` },
    { key: 'courses', label: `Courses (${courses.length})` },
    { key: 'subscription', label: 'Subscription' },
    { key: 'activity', label: 'Activity History' },
    { key: 'settings', label: 'Settings' },
  ];

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} className="pa-btn pa-btn-ghost pa-btn-sm">
          <ArrowLeft size={14} /> Back to Organizations
        </Link>
      </div>

      {/* Profile Header */}
      <div className="pa-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 14,
                background: 'var(--pa-brand-dark)',
                color: '#FFFFFF',
                fontSize: 22,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {org.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 className="pa-page-title" style={{ margin: 0 }}>{org.name}</h1>
                <StatusBadge value={org.status} />
                <span className="pa-badge pa-badge-primary">{org.planName}</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--pa-text-muted)', marginTop: 4 }}>
                <span className="pa-mono">{org.orgCode}</span> • {org.domain} • Registered {new Date(org.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="pa-page-actions">
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setEditOpen(true)}>
              <Edit3 size={15} /> Edit Profile
            </button>
            {org.status !== 'ACTIVE' ? (
              <button type="button" className="pa-btn pa-btn-primary" onClick={() => setConfirmAction('ACTIVE')}>
                <CheckCircle size={15} /> Activate
              </button>
            ) : (
              <button type="button" className="pa-btn pa-btn-danger" onClick={() => setConfirmAction('SUSPENDED')}>
                <PauseCircle size={15} /> Suspend
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="pa-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`pa-tab ${activeTab === t.key ? 'active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="pa-grid-2">
          <div className="pa-card">
            <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Organization Details</h3>
            <p style={{ marginTop: 0, color: 'var(--pa-text-body)', lineHeight: 1.55 }}>
              {org.description || 'No description provided.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16, fontSize: 13.5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={15} style={{ color: 'var(--pa-text-muted)' }} /> {org.contactPerson} ({org.contactEmail || '—'})</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={15} style={{ color: 'var(--pa-text-muted)' }} /> {org.contactNumber || '—'}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Globe size={15} style={{ color: 'var(--pa-text-muted)' }} /> {org.website || '—'}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MapPin size={15} style={{ color: 'var(--pa-text-muted)' }} /> {[org.address, org.city, org.state, org.country].filter(Boolean).join(', ') || '—'}</div>
            </div>
          </div>

          <div className="pa-card">
            <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Usage Metrics</h3>
            <div className="pa-grid-2" style={{ marginBottom: 0 }}>
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--pa-subtle)', border: '1px solid var(--pa-border)' }}>
                <div className="pa-kpi-label">Total Users</div>
                <div className="pa-kpi-value" style={{ marginTop: 6 }}>{org.totalUsers}</div>
              </div>
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--pa-subtle)', border: '1px solid var(--pa-border)' }}>
                <div className="pa-kpi-label">Total Courses</div>
                <div className="pa-kpi-value" style={{ marginTop: 6 }}>{org.totalCourses}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="pa-card">
          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: 24 }}>No users registered for this organization.</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id}>
                    <td><Link to={`/platform-admin/users/${u.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>{u.firstName} {u.lastName}</Link></td>
                    <td>{u.email}</td>
                    <td><StatusBadge value={u.role} /></td>
                    <td><StatusBadge value={u.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="pa-card">
          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr><th>Code</th><th>Course Title</th><th>Category</th><th>Enrollments</th><th>Status</th></tr>
              </thead>
              <tbody>
                {courses.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: 24 }}>No courses created by this organization.</td></tr>
                ) : courses.map((c) => (
                  <tr key={c.id}>
                    <td className="pa-mono">{c.courseCode}</td>
                    <td><Link to={`/platform-admin/courses/${c.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>{c.title}</Link></td>
                    <td>{c.category}</td>
                    <td>{c.enrollmentCount}</td>
                    <td><StatusBadge value={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'subscription' && (
        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Subscription History</h3>
          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr><th>Plan</th><th>Billing Cycle</th><th>Amount</th><th>Start Date</th><th>Expiry Date</th><th>Payment</th><th>Status</th></tr>
              </thead>
              <tbody>
                {subscriptions.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24 }}>No subscription records found.</td></tr>
                ) : subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.planName}</td>
                    <td>{s.billingCycle}</td>
                    <td>${s.amount}</td>
                    <td>{new Date(s.startDate).toLocaleDateString()}</td>
                    <td>{new Date(s.expiryDate).toLocaleDateString()}</td>
                    <td><StatusBadge value={s.paymentStatus} /></td>
                    <td><StatusBadge value={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Tenant Activity History</h3>
          {activity.length === 0 ? (
            <p style={{ color: 'var(--pa-text-muted)' }}>No audit activity recorded for this organization.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activity.map((a) => (
                <div key={a.id} style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--pa-subtle)', border: '1px solid var(--pa-border)', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.description}</div>
                    <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{a.actorName} • {a.action}</div>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{new Date(a.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 12 }}>Tenant Access & Governance</h3>
          <p style={{ color: 'var(--pa-text-muted)', marginBottom: 16 }}>
            Control tenant operational status and profile metadata.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setEditOpen(true)}>
              Edit Organization Metadata
            </button>
            <button type="button" className="pa-btn pa-btn-primary" onClick={() => setConfirmAction('ACTIVE')} disabled={org.status === 'ACTIVE'}>
              Activate Tenant
            </button>
            <button type="button" className="pa-btn pa-btn-danger" onClick={() => setConfirmAction('SUSPENDED')} disabled={org.status === 'SUSPENDED'}>
              Suspend Tenant
            </button>
          </div>
        </div>
      )}

      <OrganizationFormModal
        open={editOpen}
        mode="edit"
        initialData={org}
        plans={plans}
        submitting={submitting}
        onClose={() => setEditOpen(false)}
        onSubmit={handleSaveEdit}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title="Confirm Status Change"
        message={`Set "${org.name}" status to ${confirmAction}?`}
        confirmLabel={`Confirm ${confirmAction}`}
        variant={confirmAction === 'ACTIVE' ? 'primary' : 'danger'}
        loading={submitting}
        onConfirm={handleStatusChange}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
