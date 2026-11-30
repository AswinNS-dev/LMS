import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export function UserFormModal({ open, user, organizations = [], onClose, onSubmit, submitting }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'LEARNER',
    organizationId: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open && user) {
      setForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        role: user.role || 'LEARNER',
        organizationId: user.organizationId || '',
      });
      setErrors({});
    }
  }, [open, user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required';
    if (!form.lastName.trim()) next.lastName = 'Last name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit User Information"
      maxWidth={540}
      footer={
        <>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="pa-user-form" className="pa-btn pa-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
        </>
      }
    >
      <form id="pa-user-form" onSubmit={handleSubmit}>
        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">First Name *</label>
            <input className="pa-input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            {errors.firstName && <span className="pa-form-error">{errors.firstName}</span>}
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Last Name *</label>
            <input className="pa-input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            {errors.lastName && <span className="pa-form-error">{errors.lastName}</span>}
          </div>
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Email *</label>
          <input className="pa-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {errors.email && <span className="pa-form-error">{errors.email}</span>}
        </div>

        <div className="pa-form-group">
          <label className="pa-form-label">Phone</label>
          <input className="pa-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>

        <div className="pa-grid-2" style={{ marginBottom: 0, gap: 12 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">Role</label>
            <select className="pa-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
              <option value="ORG_ADMIN">ORG_ADMIN</option>
              <option value="INSTRUCTOR">INSTRUCTOR</option>
              <option value="LEARNER">LEARNER</option>
            </select>
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Organization</label>
            <select className="pa-select" value={form.organizationId} onChange={(e) => setForm({ ...form, organizationId: e.target.value })}>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
