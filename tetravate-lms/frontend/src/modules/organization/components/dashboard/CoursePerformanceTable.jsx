import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export const CoursePerformanceTable = ({ courses = [], onNavigateToCourses }) => {
  const publishedCourses = courses.filter(c => c.status === 'Published');
  const avgCompletion = publishedCourses.length > 0
    ? (publishedCourses.reduce((acc, c) => acc + (c.completion || 0), 0) / publishedCourses.length).toFixed(1)
    : '76.0';

  return (
    <div className="surface-card rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
              Course Performance & Completion
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              Active courses with enrolled student progress
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToCourses}
            className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            style={{ color: 'var(--color-primary)' }}
          >
            <span>View All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Table Container */}
        <div className="org-table-container">
          <table className="org-table" style={{ tableLayout: 'fixed', width: '100%', minWidth: '460px' }}>
            <thead>
              <tr>
                <th style={{ width: '48%' }}>Course</th>
                <th style={{ width: '18%' }}>Enrolled</th>
                <th style={{ width: '34%' }}>Avg. Completion</th>
              </tr>
            </thead>
            <tbody>
              {publishedCourses.map((c) => (
                <tr key={c.id}>
                  <td>
                    <p className="font-semibold truncate text-[13px]" style={{ color: 'var(--color-text-primary)' }} title={c.title}>
                      {c.title}
                    </p>
                    <span className="font-mono text-[11px] block truncate" style={{ color: 'var(--color-text-muted)' }}>
                      {c.code} • {c.instructor}
                    </span>
                  </td>
                  <td className="font-mono tabular-nums font-semibold text-[13px]" style={{ color: 'var(--color-text-body)' }}>
                    {c.enrolled}
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div
                        style={{
                          flex: 1,
                          minWidth: '60px',
                          maxWidth: '120px',
                          height: '7px',
                          borderRadius: '9999px',
                          backgroundColor: 'var(--color-progress-track, rgba(148, 163, 184, 0.2))',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${c.completion}%`,
                            height: '100%',
                            borderRadius: '9999px',
                            backgroundColor: c.completion >= 80 ? 'var(--color-success)' : 'var(--color-primary)',
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </div>
                      <span
                        className="font-mono text-[12px] font-bold tabular-nums"
                        style={{ color: c.completion >= 80 ? 'var(--color-success)' : 'var(--color-primary)' }}
                      >
                        {c.completion}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clean Bottom Summary / Alignment Footer */}
      <div className="pt-3 mt-3 border-t flex items-center justify-between text-[11.5px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          {publishedCourses.length} Curriculums Active • <strong style={{ color: 'var(--color-success)' }}>{avgCompletion}% Avg Completion</strong>
        </span>
        <button
          type="button"
          onClick={onNavigateToCourses}
          className="text-[11.5px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          style={{ color: 'var(--color-primary)' }}
        >
          <span>Curriculum Hub</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default CoursePerformanceTable;
