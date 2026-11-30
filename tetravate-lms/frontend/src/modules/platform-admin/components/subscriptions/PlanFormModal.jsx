import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export function PlanFormModal({ open, mode = 'create', initialData = null, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: 99,
    billingCycle: 'MONTHLY',
    maxUsers: 100,
    maxCourses: 25,
    storageLimitGb: 50,
    featuresText: '',
    status: 'ACTIVE',
  });

  useEffect(() => {
    if (open) {
      if (mode === 'edit' && initialData) {
        setForm({
          name: initialData.name || '',
          description: initialData.description || '',
          price: initialData.price ?? 99,
          billingCycle: initialData.billingCycle || 'MONTHLY',
          maxUsers: initialData.maxUsers ?? 100,
          maxCourses: initialData.maxCourses ?? 25,
          storageLimitGb: initialData.storageLimitGb ?? 50,
          featuresText: Array.isArray(initialData.features) ? initialData.features.join(', ') : '',
          status: initialData.status || 'ACTIVE',
        });
      } else {
        setForm({
          name: '',
          description: '',
          price: 199,
          billingCycle: 'MONTHLY',
          maxUsers: 250,
          maxCourses: 50,
          storageLimitGb: 100,
          featuresText: 'Custom Branding, Analytics, Priority Support',
          status: 'ACTIVE',
        });
      }
    }
  }, [open, mode, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const features = form.featuresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onSubmit({
      name: form.name,
      description: form.description,
      price: Number(form.price),
      billingCycle: form.billingCycle,
      maxUsers: Number(form.maxUsers),
      maxCourses: Number(form.maxCourses),
      storageLimitGb: Number(form.storageLimitGb),
      features,
      status: form.status,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? `Edit Plan — ${initialData?.name}` : 'Create Subscription Plan'}
      maxWidth={580}
      footer={
        <>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" form="pa-plan-form" className="pa-btn pa-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : mode === 'edit' ? 'Update Plan' : 'Create Plan'}
          </button>
        </>
      }
    >
      <form id="pa-plan-form" onSubmit={handleSubmit}>
        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Plan Name *</label>
            <input className="pa-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Scale" />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Price (USD) *</label>
            <input className="pa-input" type="number" min="0" step="1" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Description</label>
          <textarea className="pa-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Billing Cycle</label>
            <select className="pa-select" value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}>
              <option value="MONTHLY">Monthly</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Plan Status</label>
            <select className="pa-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div className="pa-grid-3" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Max Users</label>
            <input className="pa-input" type="number" min="1" value={form.maxUsers} onChange={(e) => setForm({ ...form, maxUsers: e.target.value })} />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Max Courses</label>
            <input className="pa-input" type="number" min="1" value={form.maxCourses} onChange={(e) => setForm({ ...form, maxCourses: e.target.value })} />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Storage (GB)</label>
            <input className="pa-input" type="number" min="1" value={form.storageLimitGb} onChange={(e) => setForm({ ...form, storageLimitGb: e.target.value })} />
          </div>
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Available Features (comma-separated)</label>
          <input className="pa-input" value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} placeholder="SSO, Custom Branding, API Access" />
        </div>
      </form>
    </Modal>
  );
}
