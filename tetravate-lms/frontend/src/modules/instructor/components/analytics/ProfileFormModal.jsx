import React, { useRef, useState } from 'react';
import { Modal, FormField, Input, FormAlert, Button } from '../shared/ui';

export function ProfileFormModal({ profile, onClose, onSave }) {
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setError('');

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    if (!trimmedFirst || trimmedFirst.length > 100) {
      setError('First name is required and must be 100 characters or fewer.');
      return;
    }
    if (!trimmedLast || trimmedLast.length > 100) {
      setError('Last name is required and must be 100 characters or fewer.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await onSave({ firstName: trimmedFirst, lastName: trimmedLast });
      if (!res?.success) {
        setError(res?.message || 'Failed to update profile.');
        return;
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      title="Edit Personal Information"
      description="Update your instructor display name across the TETRAVATE workspace."
      onClose={() => !submitting && onClose()}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-profile-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : 'Save Changes'}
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
            disabled={submitting}
            required
          />
        </FormField>
        <FormField label="Last Name" required>
          <Input
            type="text"
            maxLength={100}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>
        <FormField label="Email Address" hint="Managed by your organization administrator">
          <Input type="email" value={profile?.email || ''} disabled readOnly />
        </FormField>
      </form>
    </Modal>
  );
}
