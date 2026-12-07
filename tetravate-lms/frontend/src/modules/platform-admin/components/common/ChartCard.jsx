import React, { useState } from 'react';

const SERIES_COLORS = [
  'var(--pa-primary)',
  'var(--pa-success)',
  'var(--pa-info)',
  'var(--pa-warning)',
  'var(--pa-brand-dark)',
  'var(--pa-primary-hover)',
];

export function AreaLineChart({ data = [], height = 200, valuePrefix = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data.length) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)', fontSize: 13 }}>
        No historical records available for this period
      </div>
    );
  }

  const width = 500;
  const padL = 38;
  const padR = 20;
  const padY = 24;
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  const stepX = data.length > 1 ? (width - padL - padR) / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = data.length === 1 ? width / 2 : padL + i * stepX;
    const y = height - padY - (Number(d.value || 0) / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`
      : '';

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="paAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pa-primary)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--pa-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio, idx) => {
          const y = height - padY - ratio * (height - padY * 2);
          const tickVal = Math.round(maxVal * ratio);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--pa-border)" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--pa-text-muted)">
                {valuePrefix}{tickVal}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#paAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="var(--pa-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 6 : 4}
              fill="var(--pa-surface)"
              stroke="var(--pa-primary)"
              strokeWidth="2.5"
            />
            <text x={p.x} y={height - 5} textAnchor="middle" fontSize="11" fill="var(--pa-text-muted)">
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && points[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            right: 10,
            background: 'var(--pa-subtle)',
            border: '1px solid var(--pa-border)',
            borderRadius: 8,
            padding: '5px 10px',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--pa-text-primary)',
            boxShadow: 'var(--pa-shadow-sm)',
          }}
        >
          {points[hoverIdx].label}: {valuePrefix}{Number(points[hoverIdx].value).toLocaleString()}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data = [], height = 210, valuePrefix = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data.length) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)', fontSize: 13 }}>
        No chart data available
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0);

  return (
    <div style={{ position: 'relative', height, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      {hoverIdx !== null && data[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            background: 'var(--pa-subtle)',
            border: '1px solid var(--pa-border)',
            borderRadius: 8,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--pa-text-primary)',
          }}
        >
          {data[hoverIdx].label}: {valuePrefix}{Number(data[hoverIdx].value).toLocaleString()}
          {total > 0 ? ` (${Math.round((Number(data[hoverIdx].value) / total) * 100)}%)` : ''}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 14,
          height: height - 16,
          paddingTop: 26,
          borderBottom: '1px solid var(--pa-border)',
          paddingBottom: 6,
        }}
      >
        {data.map((d, i) => {
          const val = Number(d.value || 0);
          const pct = Math.max(8, Math.round((val / maxVal) * 100));
          const barColor = SERIES_COLORS[i % SERIES_COLORS.length];
          const isHovered = hoverIdx === i;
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
              <span
                className="pa-tabular"
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: isHovered ? 'var(--pa-text-primary)' : 'var(--pa-text-muted)',
                }}
              >
                {valuePrefix}{val.toLocaleString()}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 44,
                  height: `${pct * 0.72}%`,
                  borderRadius: '8px 8px 3px 3px',
                  background: barColor,
                  opacity: hoverIdx === null || isHovered ? 1 : 0.6,
                  transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)',
                  transformOrigin: 'bottom',
                  transition: 'height 0.25s ease, opacity 0.15s ease, transform 0.15s ease',
                }}
              />
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 500,
                  color: 'var(--pa-text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DonutChart({ data = [] }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const nonZero = data.filter((d) => Number(d.value || 0) > 0);
  const total = nonZero.reduce((sum, d) => sum + Number(d.value || 0), 0);
  if (!total) {
    return (
      <div style={{ padding: 28, textAlign: 'center', color: 'var(--pa-text-muted)', fontSize: 13 }}>
        No distribution records available
      </div>
    );
  }

  let cumulative = 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const activeItem = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <svg width="152" height="152" viewBox="0 0 152 152" style={{ flexShrink: 0 }}>
        <g transform="rotate(-90 76 76)">
          {data.map((d, idx) => {
            const val = Number(d.value || 0);
            if (!val) return null;
            const dash = (val / total) * circumference;
            const offset = -cumulative * circumference;
            cumulative += val / total;
            const isHovered = hoverIdx === idx;
            return (
              <circle
                key={d.label}
                cx="76"
                cy="76"
                r={radius}
                fill="none"
                stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                strokeWidth={isHovered ? 22 : 18}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease, opacity 0.15s ease' }}
                opacity={hoverIdx === null || isHovered ? 1 : 0.55}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            );
          })}
        </g>
        <text x="76" y="72" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--pa-text-primary)">
          {activeItem ? activeItem.value : total}
        </text>
        <text x="76" y="90" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--pa-text-muted)">
          {activeItem ? activeItem.label : 'Total'}
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 }}>
        {data.map((d, idx) => {
          const val = Number(d.value || 0);
          const pct = total ? Math.round((val / total) * 100) : 0;
          const isHovered = hoverIdx === idx;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
                padding: '4px 8px',
                borderRadius: 7,
                cursor: 'pointer',
                background: isHovered ? 'var(--pa-subtle)' : 'transparent',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: SERIES_COLORS[idx % SERIES_COLORS.length],
                  }}
                />
                <span style={{ color: 'var(--pa-text-body)', fontWeight: isHovered ? 600 : 500 }}>{d.label}</span>
              </span>
              <span className="pa-tabular" style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>
                {val} ({pct}%)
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
      <div style={{ height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pa-text-muted)', fontSize: 13 }}>
        No organization activity available
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  return (
    <div className="pa-hbar-list">
      {data.map((d, idx) => {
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
              <div
                className="pa-hbar-fill"
                style={{
                  width: `${pct}%`,
                  background: SERIES_COLORS[idx % SERIES_COLORS.length],
                }}
              />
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
