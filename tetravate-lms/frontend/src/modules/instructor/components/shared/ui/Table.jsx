import React from 'react';

/**
 * Responsive horizontally scrollable table wrapper and semantic table primitives.
 */
export function TableContainer({ className = '', children, ...props }) {
  return (
    <div className={`inst-table-wrap ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function Table({ className = '', children, ...props }) {
  return (
    <table className={`inst-table ${className}`.trim()} {...props}>
      {children}
    </table>
  );
}

export function TableHead({ children, ...props }) {
  return <thead {...props}>{children}</thead>;
}

export function TableBody({ children, ...props }) {
  return <tbody {...props}>{children}</tbody>;
}

export function TableRow({ children, ...props }) {
  return <tr {...props}>{children}</tr>;
}

export function TableHeaderCell({ align = 'left', className = '', children, ...props }) {
  const alignClass =
    align === 'right'
      ? 'inst-table-align-right'
      : align === 'center'
      ? 'inst-table-align-center'
      : '';
  return (
    <th className={`${alignClass} ${className}`.trim()} {...props}>
      {children}
    </th>
  );
}

export function TableCell({ align = 'left', className = '', children, ...props }) {
  const alignClass =
    align === 'right'
      ? 'inst-table-align-right'
      : align === 'center'
      ? 'inst-table-align-center'
      : '';
  return (
    <td className={`${alignClass} ${className}`.trim()} {...props}>
      {children}
    </td>
  );
}

export function TableActions({ className = '', children, ...props }) {
  return (
    <div className={`inst-table-actions ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
