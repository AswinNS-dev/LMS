import React, { useEffect, useRef } from 'react';

/**
 * Accessible dropdown container that closes on outside pointer click or Escape key.
 */
export function Dropdown({
  open,
  onClose,
  trigger,
  align = 'right',
  children,
  className = '',
  menuClassName = '',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose?.();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <div className={`inst-dropdown-wrap ${className}`.trim()} ref={containerRef}>
      {trigger}
      {open && (
        <div
          className={`inst-dropdown ${align === 'left' ? 'align-left' : ''} ${menuClassName}`.trim()}
          role="menu"
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function DropdownHeader({ className = '', children, ...props }) {
  return (
    <div className={`inst-dropdown-header ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function DropdownDivider() {
  return <div className="inst-dropdown-divider" role="separator" />;
}

export function DropdownItem({
  as: Component = 'button',
  danger = false,
  className = '',
  children,
  ...props
}) {
  const extraProps = Component === 'button' ? { type: props.type || 'button' } : {};
  return (
    <Component
      role="menuitem"
      className={`inst-dropdown-item ${danger ? 'danger' : ''} ${className}`.trim()}
      {...extraProps}
      {...props}
    >
      {children}
    </Component>
  );
}
