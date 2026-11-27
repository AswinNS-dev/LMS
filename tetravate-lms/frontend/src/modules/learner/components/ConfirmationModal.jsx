import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';

export function ConfirmationModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
  children,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const previouslyFocused = useRef(null);
  const busyRef = useRef(busy);
  const cancelRef = useRef(onCancel);
  busyRef.current = busy;
  cancelRef.current = onCancel;

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocused.current = document.activeElement;
    const focusTarget = dialogRef.current?.querySelector('[data-autofocus]') || dialogRef.current;
    if (focusTarget?.focus) focusTarget.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busyRef.current) cancelRef.current?.();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      if (previouslyFocused.current?.focus) previouslyFocused.current.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="lr-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel?.();
    }}>
      <div
        className={'lr-modal lr-modal--' + tone}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lr-modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="lr-modal__head">
          <span className="lr-modal__icon" aria-hidden="true">
            {tone === 'danger' ? <AlertTriangle size={20} /> : <AlertTriangle size={20} />}
          </span>
          <h2 id="lr-modal-title" className="lr-modal__title">{title}</h2>
          <button
            type="button"
            className="lr-icon-btn lr-icon-btn--ghost"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>
        {description ? <p className="lr-modal__text">{description}</p> : null}
        {children ? <div className="lr-modal__content">{children}</div> : null}
        <div className="lr-modal__actions">
          <button
            type="button"
            className="lr-btn lr-btn--secondary"
            onClick={onCancel}
            disabled={busy}
            data-autofocus
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={'lr-btn ' + (tone === 'danger' ? 'lr-btn--danger' : 'lr-btn--primary')}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
