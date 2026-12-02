import React, { useState, useMemo, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, RotateCcw, Download } from 'lucide-react';
import { SearchBar } from '../common/SearchBar';
import { Pagination } from '../common/Pagination';
import { EmptyState } from '../common/EmptyState';

export const AnalyticsTable = ({
  title,
  subtitle,
  rows = [],
  columns = [],
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters = [],
  onClearFilters,
  hasActiveFilters = false,
  onExportTab,
  defaultSortKey = null,
  defaultSortDir = 'desc',
  pageSize = 6,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your date range, search query, or report filters.',
  onRowClick,
}) => {
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, rows.length, ...filters.map((f) => f.value)]);

  const handleSort = (col) => {
    if (!col.sortable) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('desc');
    }
  };

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    return [...rows].sort((a, b) => {
      const av = col?.sortValue ? col.sortValue(a) : a[sortKey];
      const bv = col?.sortValue ? col.sortValue(b) : b[sortKey];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, columns, sortKey, sortDir]);

  const paginatedRows = sortedRows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <section className="org-rep-table-panel" aria-label={title}>
      {/* Header */}
      <div className="org-rep-table-header">
        <div>
          <h3 className="org-rep-chart-title">{title}</h3>
          {subtitle && <p className="org-rep-chart-subtitle">{subtitle}</p>}
        </div>

        <div className="org-rep-table-header-actions">
          <span className="pill-primary font-mono text-[11px] font-semibold tabular-nums">
            {rows.length} {rows.length === 1 ? 'Record' : 'Records'}
          </span>
          {onExportTab && (
            <button
              type="button"
              onClick={onExportTab}
              className="btn-secondary org-rep-btn-sm"
            >
              <Download className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
              <span>Export View</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      {(onSearchChange || filters.length > 0) && (
        <div className="org-rep-table-toolbar">
          {onSearchChange && (
            <div className="org-rep-search-wrap">
              <SearchBar
                value={searchQuery}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
              />
            </div>
          )}

          <div className="org-rep-filters-wrap">
            {filters.map((f) => (
              <select
                key={f.id}
                aria-label={f.label}
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className="input-field org-rep-filter-select"
              >
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ))}

            {hasActiveFilters && onClearFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="btn-secondary org-rep-btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table or Empty State */}
      {paginatedRows.length === 0 ? (
        <EmptyState
          iconName="FileSpreadsheet"
          title={emptyTitle}
          description={emptyDescription}
          actionText={hasActiveFilters && onClearFilters ? 'Clear Filters' : undefined}
          onAction={hasActiveFilters ? onClearFilters : undefined}
        />
      ) : (
        <div className="org-table-container">
          <table className="org-table org-rep-table">
            <thead>
              <tr>
                {columns.map((col) => {
                  const isSorted = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      style={{ textAlign: col.align || 'left' }}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col)}
                          className={`org-rep-sort-btn ${isSorted ? 'active' : ''}`}
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-60" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick && onRowClick(row)}
                  style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      style={{ textAlign: col.align || 'left' }}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalItems={sortedRows.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
      />
    </section>
  );
};

export default AnalyticsTable;
