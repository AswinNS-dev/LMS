import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, pageSize, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 4px 0',
        fontSize: '12.5px',
        color: 'var(--pa-text-muted)',
        flexWrap: 'wrap',
        gap: '10px',
      }}
    >
      <span>
        Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{total}</strong> records
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          className="pa-btn pa-btn-secondary pa-btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <span style={{ padding: '0 8px', fontWeight: 600, color: 'var(--pa-text-primary)' }}>
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="pa-btn pa-btn-secondary pa-btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
