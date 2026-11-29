import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

export const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  isDestructive = true,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="max-w-sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`${isDestructive ? 'btn-danger' : 'btn-primary'} h-9 px-4 rounded-xl text-[12.5px] cursor-pointer`}
          >
            {confirmText}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3 py-2">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: isDestructive ? 'var(--color-error-soft)' : 'var(--color-warning-soft)',
            color: isDestructive ? 'var(--color-error)' : 'var(--color-warning)',
          }}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
          {message}
        </p>
      </div>
    </Modal>
  );
};

export default ConfirmationDialog;
