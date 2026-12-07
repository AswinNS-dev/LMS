import React from 'react';
import { Layers, ArrowUpRight } from 'lucide-react';
import { CATEGORY_DISTRIBUTION } from '../../data/dashboardData';

export const EnrollmentDistribution = ({ onNavigateToCourses }) => {
  return (
    <div className="surface-card p-6 rounded-2xl flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
              Curriculum Enrollment Distribution
            </h3>
          </div>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Student admissions mapped across academic disciplines
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToCourses}
          className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none' }}
        >
          <span>Curriculums</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Stacked Ratio Bar */}
      <div className="my-auto py-3 space-y-4">
        {/* Continuous Segmented Multi-Bar */}
        <div className="space-y-1.5">
          <div className="text-[11.5px] font-medium flex flex-wrap justify-between gap-1" style={{ color: 'var(--color-text-muted)' }}>
            <span>Category Ratio Breakdown</span>
            <span className="font-mono">1,240 Total Enrollments</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-[var(--color-bg-subtle)] border" style={{ borderColor: 'var(--color-border)' }}>
            {CATEGORY_DISTRIBUTION.map((cat) => (
              <div
                key={cat.id}
                style={{
                  width: `${cat.percentage}%`,
                  backgroundColor: cat.color,
                  transition: 'width 0.4s ease',
                }}
                title={`${cat.name}: ${cat.percentage}% (${cat.students} students)`}
              />
            ))}
          </div>
        </div>

        {/* Individual Category Row Bars */}
        <div className="space-y-3 pt-1">
          {CATEGORY_DISTRIBUTION.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[12.5px]">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    {cat.name}
                  </span>
                  <span className="text-[11px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
                    ({cat.coursesCount} courses)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
                    {cat.students} learners
                  </span>
                  <span className="font-mono text-[12.5px] font-bold tabular-nums" style={{ color: cat.color }}>
                    {cat.percentage}%
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--color-progress-track, rgba(148, 163, 184, 0.2))' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${cat.percentage}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-[12px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          4 Core Faculties • Balanced Cross-Disciplinary Growth
        </span>
        <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--color-primary)' }}>
          100% Allocated
        </span>
      </div>
    </div>
  );
};

export default EnrollmentDistribution;
