import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export function AssignSubscriptionModal({ open, organizations = [], plans = [], onClose, onSubmit, submitting }) {
  const [organizationId, setOrganizationId] = useState('');
  const [planId, setPlanId] = useState('');
  const [billingCycle, setBillingCycle] = useState('MONTHLY');

  useEffect(() => {
    if (open) {
      setOrganizationId(organizations[0]?.id || '');
      setPlanId(plans[0]?.id || '');
      setBillingCycle('MONTHLY');
    }
  }, [open, organizations, plans]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ organizationId, planId, billingCycle, autoRenew: true });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign Subscription Plan"
      maxWidth={480}
      footer={
        <>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" form="pa-assign-sub-form" className="pa-btn pa-btn-primary" disabled={submitting}>
            {submitting ? 'Assigning...' : 'Assign Plan'}
          </button>
        </>
      }
    >
      <form id="pa-assign-sub-form" onSubmit={handleSubmit}>
        <div className="pa-form-group">
          <label className="pa-form-label">Organization</label>
          <select className="pa-select" value={organizationId} onChange={(e) => setOrganizationId(e.target.value)} required>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <div className="pa-form-group">
          <label className="pa-form-label">Subscription Plan</label>
          <select className="pa-select" value={planId} onChange={(e) => setPlanId(e.target.value)} required>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name} (${p.price}/mo)</option>
            ))}
          </select>
        </div>
        <div className="pa-form-group">
          <label className="pa-form-label">Billing Cycle</label>
          <select className="pa-select" value={billingCycle} onChange={(e) => setBillingCycle(e.target.value)}>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </div>
        <p style={{ fontSize: 12, color: 'var(--pa-text-muted)', marginBottom: 0 }}>
          Note: Plan assignments update tenant entitlements and billing records. External payment gateway charges are not processed directly from this portal.
        </p>
      </form>
    </Modal>
  );
}
