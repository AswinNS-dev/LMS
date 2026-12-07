import React, { useState } from 'react';

const SERIES_COLORS = ['#2563EB', '#16A34A', '#D97706', '#0284C7', '#64748B'];

export function AreaLineChart({ data = [], height = 190, valuePrefix = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data.length) {
    return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)' }}>No data available</div>;
  }

  const width = 480;
  const padX = 28;
  const padY = 20;
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  const stepX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = height - padY - ((Number(d.value || 0) / maxVal) * (height - padY * 2));
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="paAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pa-primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--pa-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio, idx) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={idx}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="var(--pa-border)"
              strokeDasharray="3 3"
            />
          );
        })}

        {points.length > 1 && <path d={areaPath} fill="url(#paAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="var(--pa-primary)" strokeWidth="2.5" strokeLinecap="round" />
        )}

        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
            <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 6 : 4} fill="var(--pa-surface)" stroke="var(--pa-primary)" strokeWidth="2.5" />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="11"
              fill="var(--pa-text-muted)"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && points[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'var(--pa-subtle)',
            border: '1px solid var(--pa-border)',
            borderRadius: 6,
            padding: '4px 9px',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--pa-text-primary)',
          }}
        >
          {points[hoverIdx].label}: {valuePrefix}{points[hoverIdx].value.toLocaleString()}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data = [], height = 190, valuePrefix = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data.length) {
    return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)' }}>No data available</div>;
  }
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height, paddingTop: 20 }}>
      {data.map((d, i) => {
        const pct = Math.max(6, Math.round((Number(d.value || 0) / maxVal) * 100));
        return (
          <div
            key={d.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 600, color: hoverIdx === i ? 'var(--pa-primary)' : 'var(--pa-text-muted)' }}>
              {valuePrefix}{d.value}
            </span>
            <div
              style={{
                width: '100%',
                maxWidth: 40,
                height: `${pct * 0.72}%`,
                borderRadius: '6px 6px 2px 2px',
                background: hoverIdx === i ? 'var(--pa-primary-hover)' : 'var(--pa-primary)',
                transition: 'height 0.25s ease, background 0.15s ease',
              }}
            />
            <span style={{ fontSize: 11, color: 'var(--pa-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ data = [] }) {
  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0);
  if (!total) {
    return <div style={{ padding: 24, textAlign: 'center', color: 'var(--pa-text-muted)' }}>No distribution data</div>;
  }

  let cumulative = 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <svg width="140" height="140" viewBox="0 0 140 140" style={{ flexShrink: 0 }}>
        <g transform="rotate(-90 70 70)">
          {data.map((d, idx) => {
            const val = Number(d.value || 0);
            const dash = (val / total) * circumference;
            const offset = -cumulative * circumference;
            cumulative += val / total;
            return (
              <circle
                key={d.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </g>
        <text x="70" y="67" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--pa-text-primary)">
          {total}
        </text>
        <text x="70" y="83" textAnchor="middle" fontSize="11" fill="var(--pa-text-muted)">
          Total
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 140 }}>
        {data.map((d, idx) => {
          const pct = Math.round((Number(d.value || 0) / total) * 100);
          return (
            <div key={d.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: SERIES_COLORS[idx % SERIES_COLORS.length],
                  }}
                />
                <span style={{ color: 'var(--pa-text-body)' }}>{d.label}</span>
              </span>
              <span style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>
                {d.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarChart({ data = [], valueSuffix = '' }) {
  if (!data.length) {
    return (
      <div style={{ height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)' }}>
        No organization activity available
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  return (
    <div className="pa-hbar-list">
      {data.map((d) => {
        const pct = Math.max(4, Math.round((Number(d.value || 0) / maxVal) * 100));
        return (
          <div key={d.label} className="pa-hbar-row">
            <div className="pa-hbar-meta">
              <span style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>{d.label}</span>
              <span className="pa-tabular" style={{ fontWeight: 600, color: 'var(--pa-text-muted)' }}>
                {d.value}{valueSuffix}
              </span>
            </div>
            <div className="pa-hbar-track">
              <div className="pa-hbar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ChartCard({ title, subtitle, action, children }) {
  return (
    <div className="pa-card">
      <div className="pa-card-header">
        <div>
          <h3 className="pa-section-title">{title}</h3>
          {subtitle && (
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
