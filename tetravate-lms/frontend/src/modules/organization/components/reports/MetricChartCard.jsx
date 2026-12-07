import React from 'react';

export const MetricChartCard = ({
  title,
  subtitle,
  type = 'bar', // 'bar' | 'line' | 'donut'
  data = [],
  height = 160,
}) => {
  return (
    <div className="surface-card rounded-2xl p-5 flex flex-col justify-between" style={{ minWidth: 0, overflow: 'hidden' }}>
      <div style={{ marginBottom: '12px' }}>
        <h4 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
          {title}
        </h4>
        {subtitle && (
          <p className="text-[12px] truncate" style={{ color: 'var(--color-text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ height: `${height}px`, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* Bar Chart */}
        {type === 'bar' && (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', paddingBottom: '4px' }}>
            {data.map((item, idx) => {
              const maxVal = Math.max(...data.map(d => d.value), 100);
              const heightPct = Math.round((item.value / maxVal) * 100);

              return (
                <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                  <span className="font-mono" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-primary)' }}>
                    {item.value}%
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '38px',
                      height: `${heightPct}%`,
                      backgroundColor: item.color || 'var(--color-primary)',
                      borderRadius: '6px 6px 0 0',
                      transition: 'height 0.3s ease',
                    }}
                  />
                  <span style={{ fontSize: '10.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '65px', textAlign: 'center' }}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Line Chart */}
        {type === 'line' && (
          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ width: '100%', height: 'calc(100% - 22px)', position: 'relative' }}>
              <svg viewBox="0 0 360 110" preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}>
                <defs>
                  <linearGradient id="lineGradMetric" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Horizontal Guide Lines */}
                <line x1="0" y1="25" x2="360" y2="25" stroke="var(--color-border)" strokeDasharray="3 3" />
                <line x1="0" y1="55" x2="360" y2="55" stroke="var(--color-border)" strokeDasharray="3 3" />
                <line x1="0" y1="85" x2="360" y2="85" stroke="var(--color-border)" strokeDasharray="3 3" />

                {/* Area Gradient */}
                <path
                  d="M 10 95 Q 80 65, 140 70 T 250 35 T 350 15 L 350 105 L 10 105 Z"
                  fill="url(#lineGradMetric)"
                />
                {/* Line Curve */}
                <path
                  d="M 10 95 Q 80 65, 140 70 T 250 35 T 350 15"
                  fill="none"
                  stroke="var(--color-primary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Data Points */}
                <circle cx="10" cy="95" r="3.5" fill="var(--color-primary)" />
                <circle cx="140" cy="70" r="3.5" fill="var(--color-primary)" />
                <circle cx="250" cy="35" r="3.5" fill="var(--color-primary)" />
                <circle cx="350" cy="15" r="3.5" fill="var(--color-primary)" />
              </svg>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--color-text-muted)', fontFamily: 'JetBrains Mono', paddingTop: '4px' }}>
              <span>Aug</span>
              <span>Sep</span>
              <span>Oct</span>
              <span>Nov</span>
            </div>
          </div>
        )}

        {/* Donut Chart */}
        {type === 'donut' && (
          <div className="org-metric-chart-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', width: '100%', height: '100%' }}>
            {/* Constrained SVG Donut Container */}
            <div style={{ width: '104px', height: '104px', position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '104px', height: '104px', transform: 'rotate(-90deg)', display: 'block' }}>
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-progress-track, var(--color-border))" strokeWidth="3.6" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-success)" strokeWidth="3.6" strokeDasharray="60 100" strokeDashoffset="0" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-primary)" strokeWidth="3.6" strokeDasharray="25 100" strokeDashoffset="-60" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-error)" strokeWidth="3.6" strokeDasharray="15 100" strokeDashoffset="-85" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <span className="font-display font-bold tabular-nums" style={{ fontSize: '15px', lineHeight: 1, color: 'var(--color-text-primary)' }}>
                  420
                </span>
                <span style={{ fontSize: '9.5px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  Total
                </span>
              </div>
            </div>

            {/* Clean Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-success)', flexShrink: 0 }} />
                <span style={{ color: 'var(--color-text-body)', whiteSpace: 'nowrap' }}>Active (60%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', flexShrink: 0 }} />
                <span style={{ color: 'var(--color-text-body)', whiteSpace: 'nowrap' }}>New (25%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-error)', flexShrink: 0 }} />
                <span style={{ color: 'var(--color-text-body)', whiteSpace: 'nowrap' }}>Inactive (15%)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MetricChartCard;
