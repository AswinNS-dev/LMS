import React from 'react';
import { BarChart3, ArrowUpRight } from 'lucide-react';
import { TOP_COURSES_BENCHMARK } from '../../data/dashboardData';

export const CoursePerformanceChart = ({ onNavigateToCourses }) => {
  return (
    <div className="surface-card p-6 rounded-2xl flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
              Top Course Completion Benchmarks
            </h3>
          </div>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Ranked by active cohort completion percentage
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToCourses}
          className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none' }}
        >
          <span>All Courses</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Horizontal Bars */}
      <div className="space-y-4 my-auto py-3">
        {TOP_COURSES_BENCHMARK.map((course) => {
          const isHigh = course.completion >= 80;
          return (
            <div key={course.id} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[12.5px]">
                <div className="min-w-0 pr-2">
                  <span className="font-semibold truncate block" style={{ color: 'var(--color-text-primary)' }}>
                    {course.title}
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    {course.code} • {course.instructor}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 text-right">
                  <span className="font-mono text-[11.5px] px-2 py-0.5 rounded pill-primary">
                    {course.enrolled} Enrolled
                  </span>
                  <span
                    className="font-mono text-[13px] font-bold tabular-nums text-right"
                    style={{ minWidth: '42px', color: isHigh ? 'var(--color-success)' : 'var(--color-primary)' }}
                  >
                    {course.completion}%
                  </span>
                </div>
              </div>

              {/* Progress Track */}
              <div
                className="w-full h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--color-progress-track, rgba(148, 163, 184, 0.2))' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${course.completion}%`,
                    background: isHigh
                      ? 'linear-gradient(90deg, #16A34A, #22C55E)'
                      : 'linear-gradient(90deg, #2563EB, #3B82F6)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-[12px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          Org Average Completion: <strong style={{ color: 'var(--color-success)' }}>77.6% (Top Quartile)</strong>
        </span>
        <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--color-primary)' }}>
          Target: 70%
        </span>
      </div>
    </div>
  );
};

export default CoursePerformanceChart;
