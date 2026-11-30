import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, title, onClose, children, footer, maxWidth = 640 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="pa-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pa-modal"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pa-modal-header">
          <h3 className="pa-section-title">{title}</h3>
          <button
            type="button"
            className="pa-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
            style={{ width: 30, height: 30 }}
          >
            <X size={16} />
          </button>
        </div>
        <div className="pa-modal-body">{children}</div>
        {footer && <div className="pa-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
