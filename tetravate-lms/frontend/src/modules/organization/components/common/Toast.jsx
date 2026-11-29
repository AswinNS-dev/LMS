import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const Toast = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isWarning = toast.type === 'warning';
  const isInfo = toast.type === 'info';

  let icon = <CheckCircle2 style={{ width: '16px', height: '16px', color: 'var(--color-success)', flexShrink: 0 }} />;
  if (isError) icon = <AlertCircle style={{ width: '16px', height: '16px', color: 'var(--color-error)', flexShrink: 0 }} />;
  if (isWarning) icon = <AlertCircle style={{ width: '16px', height: '16px', color: 'var(--color-warning)', flexShrink: 0 }} />;
  if (isInfo) icon = <Info style={{ width: '16px', height: '16px', color: 'var(--color-primary)', flexShrink: 0 }} />;

  const toastElement = (
    <div
      className="org-toast"
      role="status"
      aria-live="polite"
    >
      {icon}
      <span className="org-toast-message">
        {toast.message}
      </span>
      <button
        type="button"
        onClick={onClose}
        className="org-toast-close"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(toastElement, document.body)
    : toastElement;
};

export default Toast;
