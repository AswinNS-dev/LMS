import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || !toasts.length) return null;

  return (
    <div className="pa-toast-stack">
      {toasts.map((t) => {
        const Icon =
          t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
        const color =
          t.type === 'error'
            ? 'var(--pa-error)'
            : t.type === 'info'
            ? 'var(--pa-info)'
            : 'var(--pa-success)';
        return (
          <div key={t.id} className="pa-toast">
            <Icon size={18} style={{ color, flexShrink: 0 }} />
            <span style={{ flex: 1 }}>{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--pa-text-muted)',
                cursor: 'pointer',
                padding: 2,
              }}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
