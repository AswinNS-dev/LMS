import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Accessible form dialog used by the Phase 2 learner features.
 * Reuses the existing modal backdrop, palette and button classes.
 */
export function FormModal({
  open,
  title,
  description,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  busy = false,
  wide = false,
  error = null,
  onCancel,
  onSubmit,
  children,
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
    const target =
      dialogRef.current?.querySelector('[data-autofocus]') ||
      dialogRef.current?.querySelector('input, select, textarea, button');
    target?.focus?.();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busyRef.current) cancelRef.current?.();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="lr-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel?.();
      }}
    >
      <div
        className={'lr-modal lr-modal--primary' + (wide ? ' lr-modal--wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lr-form-modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="lr-modal__head">
          <h2 id="lr-form-modal-title" className="lr-modal__title">{title}</h2>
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
        <form
          className="lr-form-modal__form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) onSubmit?.();
          }}
        >
          {error ? (
            <div className="lr-alert lr-alert--danger" role="alert">{error}</div>
          ) : null}
          <div className="lr-modal__content">{children}</div>
          <div className="lr-modal__actions">
            <button type="button" className="lr-btn lr-btn--secondary" onClick={onCancel} disabled={busy}>
              {cancelLabel}
            </button>
            <button type="submit" className="lr-btn lr-btn--primary" disabled={busy} data-autofocus>
              {busy ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
