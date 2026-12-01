import React, { useState, useRef } from 'react';

/**
 * Lightweight accessible tooltip rendered with fixed viewport coordinates so overflow containers never clip it.
 */
export function Tooltip({ content, disabled = false, placement = 'right', children }) {
  const [coords, setCoords] = useState(null);
  const triggerRef = useRef(null);

  if (disabled || !content) {
    return children;
  }

  const show = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (placement === 'bottom') {
      setCoords({
        top: rect.bottom + 8,
        left: rect.left + rect.width / 2,
        transform: 'translateX(-50%)',
      });
      return;
    }
    setCoords({
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
      transform: 'translateY(-50%)',
    });
  };

  const hide = () => setCoords(null);

  return (
    <span
      ref={triggerRef}
      style={{ display: 'inline-flex', width: placement === 'right' ? '100%' : 'auto' }}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {coords && (
        <span
          role="tooltip"
          className="inst-tooltip"
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            transform: coords.transform,
          }}
        >
          {content}
        </span>
      )}
    </span>
  );
}
