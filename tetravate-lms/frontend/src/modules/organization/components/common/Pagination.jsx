import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  className = '',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  if (totalItems <= pageSize) return null;

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 text-[12.5px] ${className}`}>
      <span style={{ color: 'var(--color-text-muted)' }}>
        Showing <strong className="tabular-nums font-semibold" style={{ color: 'var(--color-text-primary)' }}>{startItem}–{endItem}</strong> of{' '}
        <strong className="tabular-nums font-semibold" style={{ color: 'var(--color-text-primary)' }}>{totalItems}</strong> records
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="btn-secondary h-8 px-2.5 rounded-lg disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        <span className="font-mono text-[12px] px-2 tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="btn-secondary h-8 px-2.5 rounded-lg disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
