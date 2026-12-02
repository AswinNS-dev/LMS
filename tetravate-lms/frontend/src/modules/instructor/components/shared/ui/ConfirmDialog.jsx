import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

/**
 * Reusable accessible confirmation dialog for destructive or status-changing Instructor actions.
 */
export function ConfirmDialog({
  open = true,
  title = 'Confirm Action',
  message,
  details = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'destructive',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      size="sm"
      onClose={loading ? undefined : onCancel}
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor:
              variant === 'destructive' ? 'var(--color-error-soft)' : 'var(--color-warning-soft)',
            color: variant === 'destructive' ? 'var(--color-error)' : 'var(--color-warning)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          <AlertTriangle size={18} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', fontWeight: 500, lineHeight: 1.5 }}>
            {message}
          </p>
          {details && (
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '0.4rem', lineHeight: 1.45 }}>
              {details}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
