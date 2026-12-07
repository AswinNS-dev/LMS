import React, { useState } from 'react';
import { Calendar, Download, RefreshCw, Plus, UserPlus, GraduationCap, BookPlus, Layers } from 'lucide-react';

export const DashboardHeader = ({
  adminName = 'Rohan',
  organizationName = 'Apex Tech Academy',
  selectedRange = '30D',
  onSelectRange,
  onExportReport,
  onRefresh,
  isRefreshing = false,
  onAddLearner,
  onAddInstructor,
  onCreateCourse,
  onCreateBatch,
}) => {
  const [showQuickActions, setShowQuickActions] = useState(false);

  const ranges = [
    { key: '7D', label: 'Last 7 Days' },
    { key: '30D', label: 'Last 30 Days' },
    { key: '90D', label: 'This Quarter' },
    { key: '12M', label: 'Year to Date' },
  ];

  return (
    <div className="surface-card p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-all">
      {/* Left: Executive Greeting & Heading */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded pill-primary">
            {organizationName}
          </span>
          <span className="text-[12px] flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-success)',
                display: 'inline-block',
                boxShadow: '0 0 8px var(--color-success)',
              }}
            />
            Live Executive Stream
          </span>
        </div>
        <h1 className="font-display font-bold text-[24px] sm:text-[28px] tracking-tight" style={{ color: 'var(--color-text-primary)', lineHeight: 1.15 }}>
          Good morning, {adminName}
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
          Here's what's happening at <strong>{organizationName}</strong> today.
        </p>
      </div>

      {/* Right: Date Range Toolbar & Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Date Range Selector Pills */}
        <div
          className="flex flex-wrap items-center p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--color-bg-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          {ranges.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => onSelectRange && onSelectRange(r.key)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                selectedRange === r.key
                  ? 'pill-primary shadow-xs'
                  : 'hover:text-[var(--color-text-primary)]'
              }`}
              style={
                selectedRange === r.key
                  ? { backgroundColor: 'var(--color-bg-surface)', color: 'var(--color-primary)', border: '1px solid var(--color-primary-border)' }
                  : { color: 'var(--color-text-muted)', border: '1px solid transparent', background: 'transparent' }
              }
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Refresh Action */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="org-action-btn"
          title="Refresh real-time telemetry"
          style={{ padding: '0 12px', height: '36px' }}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[var(--color-primary)]' : ''}`}
            style={{ color: 'var(--color-text-muted)' }}
          />
          <span className="hidden sm:inline text-[12px]">Refresh</span>
        </button>

        {/* Export Report Button */}
        <button
          type="button"
          onClick={onExportReport}
          className="org-action-btn primary"
          style={{ height: '36px', padding: '0 14px' }}
          title="Export complete operational report"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="text-[12.5px] font-semibold">Export Report</span>
        </button>

        {/* Quick Launch Drawer / Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setShowQuickActions(prev => !prev)}
            className="org-action-btn"
            style={{ height: '36px', padding: '0 10px', backgroundColor: 'var(--color-bg-subtle)' }}
            title="Quick Creation Actions"
          >
            <Plus className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
          </button>

          {showQuickActions && (
            <div
              className="org-dropdown-menu"
              style={{
                width: '210px',
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 6px)',
                zIndex: 40,
              }}
            >
              <div style={{ padding: '6px 10px', fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                Quick Create
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowQuickActions(false);
                  onAddLearner && onAddLearner();
                }}
                className="org-dropdown-item"
              >
                <UserPlus className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                <span>+ Add Learner</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickActions(false);
                  onAddInstructor && onAddInstructor();
                }}
                className="org-dropdown-item"
              >
                <GraduationCap className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                <span>+ Add Instructor</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickActions(false);
                  onCreateCourse && onCreateCourse();
                }}
                className="org-dropdown-item"
              >
                <BookPlus className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                <span>+ Create Course</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickActions(false);
                  onCreateBatch && onCreateBatch();
                }}
                className="org-dropdown-item"
              >
                <Layers className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                <span>+ Create Batch</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
