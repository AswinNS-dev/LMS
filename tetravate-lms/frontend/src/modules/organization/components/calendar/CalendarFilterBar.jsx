import React from 'react';
import { RotateCcw } from 'lucide-react';
import { SearchBar } from '../common/SearchBar';
import { CALENDAR_CATEGORIES, CALENDAR_AUDIENCES } from '../../data/academicCalendarMockData';

export const CalendarFilterBar = ({
  filters,
  onChangeFilters,
  onClearFilters,
  hasActiveFilters,
  courses = [],
  batches = [],
}) => {
  const update = (key, val) => {
    onChangeFilters((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="org-card p-4 cal-filter-card">
      <div className="cal-filter-grid">
        <div className="cal-filter-search">
          <SearchBar
            value={filters.search}
            onChange={(val) => update('search', val)}
            onClear={() => update('search', '')}
            placeholder="Search events, courses, batches, or rooms..."
            width="100%"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
          className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {CALENDAR_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={filters.audience}
          onChange={(e) => update('audience', e.target.value)}
          className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          aria-label="Filter by target audience"
        >
          <option value="ALL">All Audiences</option>
          {CALENDAR_AUDIENCES.map((aud) => (
            <option key={aud} value={aud}>
              {aud}
            </option>
          ))}
        </select>

        <select
          value={filters.courseId}
          onChange={(e) => update('courseId', e.target.value)}
          className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          aria-label="Filter by course"
        >
          <option value="ALL">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}: {c.title}
            </option>
          ))}
        </select>

        <select
          value={filters.batchId}
          onChange={(e) => update('batchId', e.target.value)}
          className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          aria-label="Filter by batch"
        >
          <option value="ALL">All Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <div className="cal-date-range-pair">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => update('dateFrom', e.target.value)}
            className="input-field h-9 text-[12px] font-mono"
            title="Filter start date"
            aria-label="Filter from date"
          />
          <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
            to
          </span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => update('dateTo', e.target.value)}
            className="input-field h-9 text-[12px] font-mono"
            title="Filter end date"
            aria-label="Filter to date"
          />
        </div>

        <button
          type="button"
          onClick={onClearFilters}
          disabled={!hasActiveFilters}
          className="btn-secondary h-9 px-3 rounded-xl text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-45"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear Filters</span>
        </button>
      </div>
    </div>
  );
};
