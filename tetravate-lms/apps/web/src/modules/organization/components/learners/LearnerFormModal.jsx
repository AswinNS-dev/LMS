import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { DEPARTMENTS } from '../../constants/organizationConstants';
import { UserCheck, UserPlus, AlertCircle } from 'lucide-react';

export const LearnerFormModal = ({
  isOpen,
  onClose,
  onAdd,
  onUpdate,
  initialData = null,
  existingLearners = [],
}) => {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dept: 'Cloud Engineering',
    status: 'Active',
    learnerId: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        dept: initialData.dept || 'Cloud Engineering',
        status: initialData.status || 'Active',
        learnerId: initialData.learnerId || '',
      });
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        dept: 'Cloud Engineering',
        status: 'Active',
        learnerId: '',
      });
    }
    setErrors({});
  }, [initialData, isOpen]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Learner name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Full name must be at least 2 characters';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Enter a valid corporate or academic email address';
    } else {
      // Check for duplicate emails
      const isDuplicate = existingLearners.some(
        (l) =>
          l.email.toLowerCase() === formData.email.trim().toLowerCase() &&
          (!isEditing || l.id !== initialData.id)
      );
      if (isDuplicate) {
        newErrors.email = 'A learner with this email address already exists';
      }
    }

    if (formData.phone && formData.phone.trim().length > 0) {
      const phoneDigits = formData.phone.replace(/[^0-9]/g, '');
      if (phoneDigits.length < 7) {
        newErrors.phone = 'Please enter a valid phone number (at least 7 digits)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing && onUpdate) {
      onUpdate(initialData.id, {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || '+1 (555) 019-3322',
        dept: formData.dept,
        status: formData.status,
      });
    } else if (onAdd) {
      onAdd({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || '+1 (555) 019-3322',
        dept: formData.dept,
        status: formData.status,
      });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Learner: ${initialData?.name}` : 'Register New Learner'}
      subtitle={
        isEditing
          ? 'Update learner enrollment details, department affiliation, and status.'
          : 'Create a learner account with access to organization courses, batches, and certificates.'
      }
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
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            {isEditing ? (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                Save Changes
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                Register Learner
              </>
            )}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        {isEditing && formData.learnerId && (
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
            <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              Assigned Learner ID
            </span>
            <span className="font-mono text-[12px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
              {formData.learnerId}
            </span>
          </div>
        )}

        <div>
          <label className="form-label text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1 block">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: null });
            }}
            placeholder="e.g. Maya Patel"
            className={`input-field w-full px-3 py-2 text-[13px] rounded-lg border transition-colors ${
              errors.name
                ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:bg-slate-800 dark:text-slate-100'
            }`}
          />
          {errors.name && (
            <span className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.name}
            </span>
          )}
        </div>

        <div>
          <label className="form-label text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1 block">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: null });
            }}
            placeholder="e.g. maya.p@apextech.edu"
            className={`input-field w-full px-3 py-2 text-[13px] rounded-lg border transition-colors ${
              errors.email
                ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:bg-slate-800 dark:text-slate-100'
            }`}
          />
          {errors.email && (
            <span className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.email}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1 block">
              Department <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.dept}
              onChange={(e) => setFormData({ ...formData, dept: e.target.value })}
              className="input-field w-full px-3 py-2 text-[13px] rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer dark:bg-slate-800 dark:text-slate-100"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1 block">
              Account Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="input-field w-full px-3 py-2 text-[13px] rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div>
          <label className="form-label text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1 block">
            Contact Phone <span className="text-slate-400 text-[11px] font-normal">(Optional)</span>
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => {
              setFormData({ ...formData, phone: e.target.value });
              if (errors.phone) setErrors({ ...errors, phone: null });
            }}
            placeholder="+1 (555) 019-3322"
            className={`input-field w-full px-3 py-2 text-[13px] rounded-lg border transition-colors ${
              errors.phone
                ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:bg-slate-800 dark:text-slate-100'
            }`}
          />
          {errors.phone && (
            <span className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.phone}
            </span>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default LearnerFormModal;
