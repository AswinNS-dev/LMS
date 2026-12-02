import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, RefreshCw, CalendarPlus, PauseCircle, Check, Edit3 } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';
import { PlanFormModal } from '../components/subscriptions/PlanFormModal';
import { AssignSubscriptionModal } from '../components/subscriptions/AssignSubscriptionModal';

export function SubscriptionManagement({ showToast }) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('subscriptions');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [assignOpen, setAssignOpen] = useState(false);
  const [planModal, setPlanModal] = useState({ open: false, mode: 'create', plan: null });
  const [changePlanModal, setChangePlanModal] = useState({ open: false, sub: null, planId: '' });
  const [confirmState, setConfirmState] = useState({ open: false, sub: null, action: null, label: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [sRes, pRes, oRes] = await Promise.all([
      platformAdminApi.listSubscriptions(),
      platformAdminApi.listPlans(),
      platformAdminApi.listOrganizations(),
    ]);
    if (sRes.success) setSubscriptions(sRes.data.items || []);
    if (pRes.success) setPlans(pRes.data.items || []);
    if (oRes.success) setOrganizations(oRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const metrics = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === 'ACTIVE').length;
    const expiring = subscriptions.filter((s) => s.status === 'EXPIRING').length;
    const expired = subscriptions.filter((s) => s.status === 'EXPIRED').length;
    const mrr = subscriptions
      .filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING')
      .reduce((sum, s) => sum + (s.billingCycle === 'YEARLY' ? s.amount / 12 : s.amount), 0);
    return { total: subscriptions.length, active, expiring, expired, mrr: Math.round(mrr) };
  }, [subscriptions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((s) => {
      if (q && !s.organizationName.toLowerCase().includes(q)) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      if (planFilter && s.planId !== planFilter) return false;
      return true;
    });
  }, [subscriptions, search, statusFilter, planFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleAssignSubmit = async (payload) => {
    setSubmitting(true);
    const res = await platformAdminApi.assignSubscription(payload);
    setSubmitting(false);
    if (res.success) {
      showToast('Subscription plan assigned successfully', 'success');
      setAssignOpen(false);
      loadData();
    } else {
      showToast(res.message || 'Failed to assign plan', 'error');
    }
  };

  const handlePlanSubmit = async (payload) => {
    setSubmitting(true);
    const res =
      planModal.mode === 'edit' && planModal.plan
        ? await platformAdminApi.updatePlan(planModal.plan.id, payload)
        : await platformAdminApi.createPlan(payload);
    setSubmitting(false);
    if (res.success) {
      showToast(planModal.mode === 'edit' ? 'Plan updated' : 'Plan created', 'success');
      setPlanModal({ open: false, mode: 'create', plan: null });
      loadData();
    } else {
      showToast(res.message || 'Plan save failed', 'error');
    }
  };

  const handleChangePlanSubmit = async (e) => {
    e.preventDefault();
    if (!changePlanModal.sub) return;
    setSubmitting(true);
    const res = await platformAdminApi.updateSubscription(changePlanModal.sub.id, {
      action: 'CHANGE_PLAN',
      planId: changePlanModal.planId,
    });
    setSubmitting(false);
    if (res.success) {
      showToast('Subscription plan changed successfully', 'success');
      setChangePlanModal({ open: false, sub: null, planId: '' });
      loadData();
    } else {
      showToast(res.message || 'Failed to change plan', 'error');
    }
  };

  const handleConfirmAction = async () => {
    const { sub, action } = confirmState;
    if (!sub) return;
    setSubmitting(true);
    const payload =
      action === 'EXTEND'
        ? { action: 'EXTEND', extendDays: 30 }
        : action === 'RENEW'
        ? { action: 'RENEW' }
        : { action: 'SET_STATUS', status: 'SUSPENDED' };

    const res = await platformAdminApi.updateSubscription(sub.id, payload);
    setSubmitting(false);
    if (res.success) {
      showToast(`Subscription updated (${confirmState.label})`, 'success');
      setConfirmState({ open: false, sub: null, action: null, label: '' });
      loadData();
    } else {
      showToast(res.message || 'Action failed', 'error');
    }
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Subscription Management</h1>
          <p className="pa-page-subtitle">
            Manage organization subscriptions, billing cycles, renewals, and global SaaS plan tiers.
          </p>
        </div>
        <div className="pa-page-actions">
          <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setPlanModal({ open: true, mode: 'create', plan: null })}>
            <Plus size={15} /> Create Plan
          </button>
          <button type="button" className="pa-btn pa-btn-primary" onClick={() => setAssignOpen(true)}>
            <Plus size={15} /> Assign Plan
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="pa-kpi-grid">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Subscriptions</span>
          <div className="pa-kpi-value">{metrics.total}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Active Subscriptions</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>{metrics.active}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Expiring Soon</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-warning)' }}>{metrics.expiring}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Expired</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-error)' }}>{metrics.expired}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Monthly Recurring Revenue</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-primary)' }}>${metrics.mrr.toLocaleString()}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Annual Recurring Revenue</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>${(metrics.mrr * 12).toLocaleString()}</div>
        </div>
      </div>

      <div className="pa-tabs">
        <button type="button" className={`pa-tab ${activeTab === 'subscriptions' ? 'active' : ''}`} onClick={() => setActiveTab('subscriptions')}>
          Organization Subscriptions ({subscriptions.length})
        </button>
        <button type="button" className={`pa-tab ${activeTab === 'plans' ? 'active' : ''}`} onClick={() => setActiveTab('plans')}>
          Plans & Comparison ({plans.length})
        </button>
      </div>

      {activeTab === 'subscriptions' && (
        <div className="pa-card">
          <div className="pa-filter-bar">
            <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 200 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--pa-text-muted)' }} />
              <input
                className="pa-input"
                style={{ width: '100%', paddingLeft: 32 }}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search organization..."
              />
            </div>

            <select className="pa-select" value={planFilter} onChange={(e) => { setPlanFilter(e.target.value); setPage(1); }}>
              <option value="">All Plans</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select className="pa-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="EXPIRING">Expiring</option>
              <option value="EXPIRED">Expired</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Plan</th>
                  <th>Start Date</th>
                  <th>Expiry Date</th>
                  <th>Billing Cycle</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32 }}>Loading subscriptions...</td></tr>
                ) : paginated.length === 0 ? (
                  <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No subscriptions found.</td></tr>
                ) : (
                  paginated.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link to={`/platform-admin/organizations/${s.organizationId}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                          {s.organizationName}
                        </Link>
                      </td>
                      <td><span className="pa-badge pa-badge-primary">{s.planName}</span></td>
                      <td>{new Date(s.startDate).toLocaleDateString()}</td>
                      <td>{new Date(s.expiryDate).toLocaleDateString()}</td>
                      <td>{s.billingCycle}</td>
                      <td style={{ fontWeight: 600 }}>${s.amount.toLocaleString()}</td>
                      <td><StatusBadge value={s.paymentStatus} /></td>
                      <td><StatusBadge value={s.status} /></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <button type="button" className="pa-btn pa-btn-secondary pa-btn-sm" onClick={() => setChangePlanModal({ open: true, sub: s, planId: s.planId })}>
                            Change Plan
                          </button>
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30 }} title="Extend +30 Days" onClick={() => setConfirmState({ open: true, sub: s, action: 'EXTEND', label: 'Extend 30 Days' })}>
                            <CalendarPlus size={14} />
                          </button>
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-success)' }} title="Renew Subscription" onClick={() => setConfirmState({ open: true, sub: s, action: 'RENEW', label: 'Renew' })}>
                            <RefreshCw size={14} />
                          </button>
                          {s.status !== 'SUSPENDED' && (
                            <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-error)' }} title="Suspend Subscription" onClick={() => setConfirmState({ open: true, sub: s, action: 'SUSPEND', label: 'Suspend' })}>
                              <PauseCircle size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="pa-grid-3">
          {plans.map((p) => (
            <div key={p.id} className="pa-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h3 className="pa-section-title">{p.name}</h3>
                  <StatusBadge value={p.status} />
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--pa-text-primary)', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  ${p.price} <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--pa-text-muted)' }}>/ {p.billingCycle.toLowerCase()}</span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--pa-text-muted)', marginTop: 8, lineHeight: 1.5 }}>{p.description}</p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: '12px 0', borderTop: '1px solid var(--pa-border)', borderBottom: '1px solid var(--pa-border)', margin: '14px 0', fontSize: 12 }}>
                  <div><div style={{ color: 'var(--pa-text-muted)' }}>Users</div><strong>{p.maxUsers}</strong></div>
                  <div><div style={{ color: 'var(--pa-text-muted)' }}>Courses</div><strong>{p.maxCourses}</strong></div>
                  <div><div style={{ color: 'var(--pa-text-muted)' }}>Storage</div><strong>{p.storageLimitGb} GB</strong></div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                  {(p.features || []).map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
                      <Check size={14} style={{ color: 'var(--pa-success)', flexShrink: 0 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="pa-btn pa-btn-secondary"
                style={{ width: '100%' }}
                onClick={() => setPlanModal({ open: true, mode: 'edit', plan: p })}
              >
                <Edit3 size={14} /> Edit Plan
              </button>
            </div>
          ))}
        </div>
      )}

      <AssignSubscriptionModal
        open={assignOpen}
        organizations={organizations}
        plans={plans}
        submitting={submitting}
        onClose={() => setAssignOpen(false)}
        onSubmit={handleAssignSubmit}
      />

      <PlanFormModal
        open={planModal.open}
        mode={planModal.mode}
        initialData={planModal.plan}
        submitting={submitting}
        onClose={() => setPlanModal({ open: false, mode: 'create', plan: null })}
        onSubmit={handlePlanSubmit}
      />

      <Modal
        open={changePlanModal.open}
        title={`Change Plan — ${changePlanModal.sub?.organizationName || ''}`}
        onClose={() => setChangePlanModal({ open: false, sub: null, planId: '' })}
        maxWidth={440}
        footer={
          <>
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setChangePlanModal({ open: false, sub: null, planId: '' })}>Cancel</button>
            <button type="submit" form="pa-change-plan-form" className="pa-btn pa-btn-primary" disabled={submitting}>
              {submitting ? 'Updating...' : 'Confirm Plan Change'}
            </button>
          </>
        }
      >
        <form id="pa-change-plan-form" onSubmit={handleChangePlanSubmit}>
          <div className="pa-form-group">
            <label className="pa-form-label">Select New Plan</label>
            <select className="pa-select" value={changePlanModal.planId} onChange={(e) => setChangePlanModal({ ...changePlanModal, planId: e.target.value })}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (${p.price}/{p.billingCycle.toLowerCase()})</option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        title={`Confirm ${confirmState.label}`}
        message={`Are you sure you want to ${confirmState.label.toLowerCase()} for "${confirmState.sub?.organizationName}"?`}
        confirmLabel={confirmState.label}
        variant={confirmState.action === 'SUSPEND' ? 'danger' : 'primary'}
        loading={submitting}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, sub: null, action: null, label: '' })}
      />
    </div>
  );
}
