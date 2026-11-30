import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

const INITIAL_FORM = {
  name: '',
  logoUrl: '',
  description: '',
  contactEmail: '',
  contactNumber: '',
  website: '',
  address: '',
  country: '',
  state: '',
  city: '',
  contactPerson: '',
  subscriptionPlanId: '',
  status: 'ACTIVE',
};

export function OrganizationFormModal({
  open,
  mode = 'create',
  initialData = null,
  plans = [],
  onClose,
  onSubmit,
  submitting = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (mode === 'edit' && initialData) {
        setForm({
          name: initialData.name || '',
          logoUrl: initialData.logoUrl || '',
          description: initialData.description || '',
          contactEmail: initialData.contactEmail || '',
          contactNumber: initialData.contactNumber || '',
          website: initialData.website || '',
          address: initialData.address || '',
          country: initialData.country || '',
          state: initialData.state || '',
          city: initialData.city || '',
          contactPerson: initialData.contactPerson || '',
          subscriptionPlanId: initialData.subscriptionPlanId || plans[0]?.id || '',
          status: initialData.status || 'ACTIVE',
        });
      } else {
        setForm({ ...INITIAL_FORM, subscriptionPlanId: plans[0]?.id || '' });
      }
      setErrors({});
    }
  }, [open, mode, initialData, plans]);

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Organization name is required';
    if (!form.contactPerson.trim()) next.contactPerson = 'Contact person is required';
    if (!form.contactEmail.trim()) {
      next.contactEmail = 'Organization email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      next.contactEmail = 'Enter a valid email address';
    }
    if (!form.subscriptionPlanId && plans.length) {
      next.subscriptionPlanId = 'Select a subscription plan';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Organization' : 'Add New Organization'}
      maxWidth={720}
      footer={
        <>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="pa-org-form" className="pa-btn pa-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Create Organization'}
          </button>
        </>
      }
    >
      <form id="pa-org-form" onSubmit={handleSubmit}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--pa-primary)', marginBottom: 10 }}>
          1. Organization Identity
        </div>
        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Organization Name *</label>
            <input className="pa-input" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Horizon Tech Academy" />
            {errors.name && <span className="pa-form-error">{errors.name}</span>}
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Organization Logo URL</label>
            <input className="pa-input" value={form.logoUrl} onChange={(e) => setField('logoUrl', e.target.value)} placeholder="https://..." />
          </div>
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Organization Description</label>
          <textarea className="pa-textarea" value={form.description} onChange={(e) => setField('description', e.target.value)} placeholder="Brief overview of the tenant organization..." />
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--pa-primary)', margin: '14px 0 10px' }}>
          2. Contact & Location
        </div>
        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Contact Person *</label>
            <input className="pa-input" value={form.contactPerson} onChange={(e) => setField('contactPerson', e.target.value)} placeholder="Full name" />
            {errors.contactPerson && <span className="pa-form-error">{errors.contactPerson}</span>}
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Organization Email *</label>
            <input className="pa-input" type="email" value={form.contactEmail} onChange={(e) => setField('contactEmail', e.target.value)} placeholder="admin@organization.com" />
            {errors.contactEmail && <span className="pa-form-error">{errors.contactEmail}</span>}
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Contact Number</label>
            <input className="pa-input" value={form.contactNumber} onChange={(e) => setField('contactNumber', e.target.value)} placeholder="+1 (555) 000-0000" />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Website</label>
            <input className="pa-input" value={form.website} onChange={(e) => setField('website', e.target.value)} placeholder="https://organization.com" />
          </div>
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Address</label>
          <input className="pa-input" value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder="Street address, suite" />
        </div>

        <div className="pa-grid-3" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Country</label>
            <input className="pa-input" value={form.country} onChange={(e) => setField('country', e.target.value)} placeholder="Country" />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">State</label>
            <input className="pa-input" value={form.state} onChange={(e) => setField('state', e.target.value)} placeholder="State / Province" />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">City</label>
            <input className="pa-input" value={form.city} onChange={(e) => setField('city', e.target.value)} placeholder="City" />
          </div>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--pa-primary)', margin: '14px 0 10px' }}>
          3. Subscription & Status
        </div>
        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Subscription Plan *</label>
            <select className="pa-select" value={form.subscriptionPlanId} onChange={(e) => setField('subscriptionPlanId', e.target.value)}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.price}/{p.billingCycle.toLowerCase()})
                </option>
              ))}
            </select>
            {errors.subscriptionPlanId && <span className="pa-form-error">{errors.subscriptionPlanId}</span>}
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Organization Status</label>
            <select className="pa-select" value={form.status} onChange={(e) => setField('status', e.target.value)}>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending Approval</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
