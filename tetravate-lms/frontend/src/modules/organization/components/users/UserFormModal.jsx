import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { USER_ROLES, DEPARTMENTS } from '../../constants/organizationConstants';

export const UserFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialRole = 'Learner',
  initialData = null,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: initialRole,
    dept: 'Cloud Engineering',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        role: initialData.role || initialRole,
        dept: initialData.dept || 'Cloud Engineering',
      });
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        role: initialRole,
        dept: 'Cloud Engineering',
      });
    }
    setErrors({});
  }, [initialData, initialRole, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Invalid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit User Details' : `Add New ${formData.role}`}
      subtitle="Configure account identity, department allocation, and role-based permissions."
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            {initialData ? 'Save Changes' : 'Create User'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        <div>
          <label className="form-label">Full Name *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Priya Sharma"
            className="input-field"
          />
          {errors.name && <span className="text-[11px] text-red-500 mt-1 block">{errors.name}</span>}
        </div>

        <div>
          <label className="form-label">Email Address *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="e.g. priya.s@apextech.edu"
            className="input-field"
          />
          {errors.email && <span className="text-[11px] text-red-500 mt-1 block">{errors.email}</span>}
        </div>

        <div>
          <label className="form-label">Phone Number</label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="e.g. +1 (555) 019-2834"
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label">Role Permission *</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="input-field cursor-pointer"
            >
              <option value={USER_ROLES.LEARNER}>{USER_ROLES.LEARNER}</option>
              <option value={USER_ROLES.INSTRUCTOR}>{USER_ROLES.INSTRUCTOR}</option>
              <option value={USER_ROLES.ORG_ADMIN}>{USER_ROLES.ORG_ADMIN}</option>
            </select>
          </div>

          <div>
            <label className="form-label">Department *</label>
            <select
              value={formData.dept}
              onChange={(e) => setFormData({ ...formData, dept: e.target.value })}
              className="input-field cursor-pointer"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-3 rounded-xl border text-[11.5px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
          <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            Multi-Tenant Data Policy:
          </p>
          <p style={{ color: 'var(--color-text-muted)' }}>
            This user account will be scoped strictly to this organization. Password setup instructions will be emailed upon creation.
          </p>
        </div>
      </form>
    </Modal>
  );
};

export default UserFormModal;
