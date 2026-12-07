import React, { useState } from 'react';
import { PieChart, ArrowUpRight } from 'lucide-react';
import { LEARNER_PROGRESSION_DATA } from '../../data/dashboardData';

export const LearnerProgressChart = ({ onNavigateToLearners }) => {
  const [activeSegment, setActiveSegment] = useState(null);

  // SVG Donut calculation
  // radius = 38, circumference = 2 * PI * 38 = 238.76
  const r = 38;
  const circumference = 2 * Math.PI * r;

  // Compute strokeDasharray and offset for each segment
  let cumulativePercentage = 0;
  const segments = LEARNER_PROGRESSION_DATA.map((item) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((cumulativePercentage / 100) * circumference);
    cumulativePercentage += item.percentage;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div className="surface-card p-6 rounded-2xl flex flex-col justify-between h-full relative">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
              Learner Progression Status
            </h3>
          </div>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Real-time cohort retention & completion breakdown
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToLearners}
          className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none' }}
        >
          <span>Learner Roster</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Donut Visualizer + Interactive Legend */}
      <div
        className="org-learner-progress-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          margin: 'auto 0',
          padding: '16px 0',
          minWidth: 0,
        }}
      >
        {/* SVG Donut */}
        <div
          style={{
            position: 'relative',
            width: '118px',
            height: '118px',
            minWidth: '118px',
            minHeight: '118px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="118"
            height="118"
            viewBox="0 0 100 100"
            style={{
              width: '118px',
              height: '118px',
              transform: 'rotate(-90deg)',
              overflow: 'visible',
              display: 'block',
            }}
          >
            {/* Background Track */}
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="var(--color-progress-track, rgba(148, 163, 184, 0.2))"
              strokeWidth="9"
            />

            {/* Interactive Segments */}
            {segments.map((seg) => {
              const isHovered = activeSegment === seg.key;
              return (
                <circle
                  key={seg.key}
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? '11' : '8.5'}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  strokeLinecap="round"
                  onMouseEnter={() => setActiveSegment(seg.key)}
                  onMouseLeave={() => setActiveSegment(null)}
                  className="cursor-pointer transition-all duration-200"
                  style={{
                    filter: isHovered ? `drop-shadow(0 0 6px ${seg.color})` : 'none',
                  }}
                />
              );
            })}
          </svg>

          {/* Center Cutout Metrics */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              className="font-display font-bold text-[20px] tabular-nums"
              style={{ color: 'var(--color-text-primary)', lineHeight: 1 }}
            >
              {activeSegment
                ? segments.find((s) => s.key === activeSegment)?.count
                : '425'}
            </span>
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginTop: '3px',
              }}
            >
              {activeSegment
                ? segments.find((s) => s.key === activeSegment)?.label.split(' ')[0]
                : 'Total Enrolled'}
            </span>
          </div>
        </div>

        {/* Clean Interactive Legend */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', flex: 1, minWidth: 0 }}>
          {segments.map((item) => {
            const isHovered = activeSegment === item.key;
            return (
              <div
                key={item.key}
                onMouseEnter={() => setActiveSegment(item.key)}
                onMouseLeave={() => setActiveSegment(null)}
                className={`p-2 rounded-xl border cursor-pointer transition-all ${
                  isHovered ? 'scale-[1.01]' : ''
                }`}
                style={{
                  backgroundColor: isHovered ? 'var(--color-bg-subtle)' : 'transparent',
                  borderColor: isHovered ? item.color : 'var(--color-border)',
                }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[11.5px] font-semibold whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11.5px] font-bold tabular-nums shrink-0" style={{ color: item.color }}>
                    {item.percentage}%
                  </span>
                </div>
                <div
                  className="flex items-center justify-between gap-2 text-[10.5px] mt-1 pl-4"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  <span className="leading-tight">{item.subText}</span>
                  <span className="font-mono font-semibold shrink-0">{item.count}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Benchmark */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-[12px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          Cohort Retention Rate: <strong style={{ color: 'var(--color-success)' }}>85% Active + Certified</strong>
        </span>
        <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--color-primary)' }}>
          Apex Standard
        </span>
      </div>
    </div>
  );
};

export default LearnerProgressChart;
