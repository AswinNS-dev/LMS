import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { DEPARTMENTS } from '../../constants/organizationConstants';
import { UserCheck, UserPlus } from 'lucide-react';

export const InstructorInviteModal = ({
  isOpen,
  onClose,
  onInvite,
  onUpdate,
  initialData = null,
}) => {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    dept: 'Cloud & AI',
    spec: '',
    qualifications: '',
    phone: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        email: initialData.email || '',
        dept: initialData.dept || 'Cloud & AI',
        spec: initialData.spec || '',
        qualifications: initialData.qualifications || '',
        phone: initialData.phone || '',
      });
    } else {
      setFormData({
        name: '',
        email: '',
        dept: 'Cloud & AI',
        spec: '',
        qualifications: '',
        phone: '',
      });
    }
    setErrors({});
  }, [initialData, isOpen]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Instructor name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Enter a valid academic or professional email';
    }
    if (!formData.spec.trim()) newErrors.spec = 'Specialization area is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing && onUpdate) {
      onUpdate(initialData.id, formData);
    } else if (onInvite) {
      onInvite(formData);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Faculty Record: ${initialData?.name}` : 'Add Faculty Instructor'}
      subtitle={
        isEditing
          ? 'Update academic appointment details, department, and contact info.'
          : 'Issue an organization instructor invitation with academic privileges.'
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
                <UserCheck style={{ width: '14px', height: '14px', color: '#FFFFFF' }} />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <UserPlus style={{ width: '14px', height: '14px', color: '#FFFFFF' }} />
                <span>Send Faculty Invitation</span>
              </>
            )}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        <div>
          <label className="form-label">Instructor Full Name *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: null });
            }}
            placeholder="e.g. Dr. Radhika Sen"
            className="input-field"
          />
          {errors.name && <span className="text-[11px] text-red-500 mt-1 block">{errors.name}</span>}
        </div>

        <div>
          <label className="form-label">Email Address *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: null });
            }}
            placeholder="e.g. radhika.s@apextech.edu"
            className="input-field"
          />
          {errors.email && <span className="text-[11px] text-red-500 mt-1 block">{errors.email}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

          <div>
            <label className="form-label">Contact Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+1 (555) 012-4455"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Area of Specialization *</label>
          <input
            type="text"
            value={formData.spec}
            onChange={(e) => {
              setFormData({ ...formData, spec: e.target.value });
              if (errors.spec) setErrors({ ...errors, spec: null });
            }}
            placeholder="e.g. Distributed Consensus & Cloud Storage"
            className="input-field"
          />
          {errors.spec && <span className="text-[11px] text-red-500 mt-1 block">{errors.spec}</span>}
        </div>

        <div>
          <label className="form-label">Academic Credentials & Qualifications</label>
          <input
            type="text"
            value={formData.qualifications}
            onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
            placeholder="e.g. Ph.D. in Computer Science, 12 Yrs Industry Experience"
            className="input-field"
          />
        </div>
      </form>
    </Modal>
  );
};

export default InstructorInviteModal;
