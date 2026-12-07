import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export const DetailDrawer = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = (
    <>
      {/* Backdrop */}
      <div
        className="drawer-overlay"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside
        className="drawer-panel"
        style={{
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        }}
      >
        {/* Header */}
        <div className="p-5 flex items-center justify-between border-b shrink-0" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h3 className="font-display font-bold text-[16.5px]" style={{ color: 'var(--color-text-primary)' }}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            style={{ color: 'var(--color-text-muted)' }}
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4 custom-scroll">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="p-4 border-t flex flex-wrap items-center justify-end gap-2.5 shrink-0" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-subtle)' }}>
            {footer}
          </div>
        )}
      </aside>
    </>
  );

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
};

export default DetailDrawer;
