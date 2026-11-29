import React from 'react';
import { createPortal } from 'react-dom';
import { X, Copy } from 'lucide-react';
import { PALETTE_TOKENS } from '../../constants/designTokens';

export const PaletteDrawer = ({ isOpen, onClose, onCopyHex }) => {
  if (!isOpen) return null;

  const content = (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <aside
        className="drawer-panel max-w-sm"
        style={{ transform: isOpen ? 'translateX(0)' : 'translateX(100%)' }}
      >
        <div className="p-5 flex items-center justify-between border-b shrink-0" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
              Palette Token Spec
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              Enterprise Design System V1.0 tokens
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            style={{ color: 'var(--color-text-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-2.5 custom-scroll">
          {PALETTE_TOKENS.map((token) => (
            <button
              key={token.name}
              type="button"
              onClick={() => onCopyHex(token.hex)}
              className="w-full p-2.5 rounded-xl border flex items-center justify-between text-left hover:opacity-85 transition-opacity cursor-pointer group"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: 'var(--color-bg-subtle)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-7 h-7 rounded-lg shrink-0 border border-slate-300 dark:border-slate-700 shadow-xs"
                  style={{ backgroundColor: token.hex }}
                />
                <div className="min-w-0">
                  <p className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                    {token.name}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--color-text-muted)' }}>
                    {token.role}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <span className="font-mono font-semibold text-[11.5px]" style={{ color: 'var(--color-primary)' }}>
                  {token.hex}
                </span>
                <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--color-primary)' }} />
              </div>
            </button>
          ))}
        </div>
      </aside>
    </>
  );

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
};

export default PaletteDrawer;
