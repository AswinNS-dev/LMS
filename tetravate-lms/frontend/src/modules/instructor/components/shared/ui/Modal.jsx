import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

const MODAL_SIZE_CLASS = {
  sm: 'inst-modal-sm',
  md: 'inst-modal-md',
  lg: 'inst-modal-lg',
};

/**
 * Accessible Instructor modal dialog with Escape handling, backdrop dismiss, and responsive sizing.
 */
export function Modal({
  open = true,
  title,
  onClose,
  size = 'md',
  footer = null,
  closeOnBackdrop = true,
  children,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = MODAL_SIZE_CLASS[size] || MODAL_SIZE_CLASS.md;

  return (
    <div
      className="inst-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={`inst-modal ${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
      >
        <div className="inst-modal-header">
          <h3 id={titleId} className="inst-modal-title">
            {title}
          </h3>
          <IconButton onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </IconButton>
        </div>

        <div className="inst-modal-body">{children}</div>

        {footer && <div className="inst-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
