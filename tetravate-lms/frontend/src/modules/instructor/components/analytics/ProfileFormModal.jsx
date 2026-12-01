import React, { useState } from 'react';
import { Modal, FormField, Input, FormAlert, Button } from '../shared/ui';

export function ProfileFormModal({ profile, onClose, onSave }) {
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await onSave({ firstName, lastName });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to update profile');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title="Edit Profile"
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="inst-profile-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : 'Save Profile'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form
        id="inst-profile-form"
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        <FormField label="First Name" required>
          <Input
            type="text"
            maxLength={100}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </FormField>
        <FormField label="Last Name" required>
          <Input
            type="text"
            maxLength={100}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </FormField>
        <p style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
          Email and organization membership are managed by your organization administrator.
        </p>
      </form>
    </Modal>
  );
}
