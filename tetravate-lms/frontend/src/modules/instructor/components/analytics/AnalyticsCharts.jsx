import React, { useState } from 'react';

const CHART_COLORS = {
  primary: '#2563eb',
  success: '#16a34a',
  warning: '#d97706',
  error: '#dc2626',
  neutral: '#64748b',
};

function EmptyChart({ message }) {
  return (
    <div
      style={{
        height: 210,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '1rem',
        color: 'var(--color-text-muted)',
        fontSize: 13,
        border: '1px dashed var(--color-border)',
        borderRadius: 10,
      }}
    >
      {message || 'No data available for the selected filters.'}
    </div>
  );
}

export function TrendLineChart({
  data = [],
  series = [],
  xKey = 'label',
  height = 220,
  emptyMessage,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hiddenKeys, setHiddenKeys] = useState({});

  if (!data || data.length === 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  const visibleSeries = series.filter((s) => !hiddenKeys[s.key]);
  const activeSeries = visibleSeries.length > 0 ? visibleSeries : series;

  const toggleSeries = (key) => {
    setHiddenKeys((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const remaining = series.filter((s) => !next[s.key]);
      if (remaining.length === 0) return prev; // Keep at least 1 series visible
      return next;
    });
  };

  const width = 560;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 32;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const allVals = data.flatMap((d) => activeSeries.map((s) => Number(d[s.key]) || 0));
  const maxVal = Math.max(4, ...allVals);
  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  const getX = (i) =>
    data.length === 1 ? padL + innerW / 2 : padL + (i / (data.length - 1)) * innerW;
  const getY = (val) => padT + innerH - ((Number(val) || 0) / maxVal) * innerH;
  const baseY = padT + innerH;

  return (
    <div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', minWidth: 280, height: 'auto', display: 'block' }}
          role="img"
          aria-label="Activity trend chart"
        >
          {yTicks.map((t) => {
            const y = getY(t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--color-text-muted)"
                >
                  {t}
                </text>
              </g>
            );
          })}

          {activeSeries.map((s, sIdx) => {
            const pts = data.map((d, i) => `${getX(i)},${getY(d[s.key])}`).join(' ');
            const areaPts =
              data.length > 1
                ? `${getX(0)},${baseY} ${pts} ${getX(data.length - 1)},${baseY}`
                : null;
            return (
              <g key={s.key}>
                {sIdx === 0 && areaPts && (
                  <polygon
                    points={areaPts}
                    fill={s.color || CHART_COLORS.primary}
                    fillOpacity="0.1"
                  />
                )}
                <polyline
                  fill="none"
                  stroke={s.color || CHART_COLORS.primary}
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pts}
                />
                {data.map((d, i) => (
                  <circle
                    key={`${s.key}-${i}`}
                    cx={getX(i)}
                    cy={getY(d[s.key])}
                    r={hoverIdx === i ? 5 : 3.4}
                    fill={s.color || CHART_COLORS.primary}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                ))}
              </g>
            );
          })}

          {data.map((d, i) => {
            if (data.length > 7 && i % 2 !== 0 && i !== data.length - 1) return null;
            return (
              <text
                key={`x-${i}`}
                x={getX(i)}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fill="var(--color-text-muted)"
              >
                {d[xKey]}
              </text>
            );
          })}
        </svg>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginTop: 8,
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {series.map((s) => {
            const isHidden = Boolean(hiddenKeys[s.key]);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={!isHidden}
                onClick={() => toggleSeries(s.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 4px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  opacity: isHidden ? 0.45 : 1,
                  font: 'inherit',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 999,
                    backgroundColor: s.color || CHART_COLORS.primary,
                  }}
                />
                <span
                  style={{
                    color: 'var(--color-text-body)',
                    textDecoration: isHidden ? 'line-through' : 'none',
                  }}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>

        {hoverIdx !== null && data[hoverIdx] && (
          <span style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
            {data[hoverIdx][xKey]}:{' '}
            {activeSeries.map((s) => `${s.label} ${data[hoverIdx][s.key] ?? 0}`).join(' · ')}
          </span>
        )}
      </div>
    </div>
  );
}

export function ComparisonBarChart({
  data = [],
  valueSuffix = '%',
  maxValue = 100,
  emptyMessage,
  onBarClick,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  const computedMax = Math.max(maxValue || 1, ...data.map((d) => Number(d.value) || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {data.map((item, idx) => {
        const val = item.value !== null && item.value !== undefined ? Number(item.value) : 0;
        const pct = Math.min(100, Math.max(0, (val / computedMax) * 100));
        const isHovered = hoverIdx === idx;
        const clickable = typeof onBarClick === 'function';
        return (
          <div
            key={item.id || item.label}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={() => clickable && onBarClick(item)}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onKeyDown={(e) => {
              if (clickable && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onBarClick(item);
              }
            }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              cursor: clickable ? 'pointer' : 'default',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 8,
                fontSize: 12.5,
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={item.label}
              >
                {item.label}
              </span>
              <span style={{ fontWeight: 600, color: 'var(--color-text-body)', flexShrink: 0 }}>
                {item.subtitle ? `${item.subtitle} · ` : ''}
                {item.value !== null && item.value !== undefined
                  ? `${item.value}${valueSuffix}`
                  : '—'}
              </span>
            </div>
            <div
              style={{
                height: 9,
                borderRadius: 999,
                backgroundColor: 'var(--color-bg-subtle)',
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: item.color || CHART_COLORS.primary,
                  opacity: isHovered ? 0.82 : 1,
                  transition: 'width 0.25s ease, opacity 0.15s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DistributionDonutChart({
  segments = [],
  centerLabel = 'Total',
  emptyMessage,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);

  if (total === 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  const size = 152;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const hoveredSeg = hoverIdx !== null ? segments[hoverIdx] : null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        flexWrap: 'wrap',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${centerLabel} distribution chart`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={stroke}
        />
        {segments.map((seg, idx) => {
          const val = Number(seg.value) || 0;
          if (val <= 0) return null;
          const dash = (val / total) * circumference;
          const offset = -cumulative;
          cumulative += dash;
          const isHovered = hoverIdx === idx;
          return (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color || CHART_COLORS.primary}
              strokeWidth={isHovered ? stroke + 3 : stroke}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease' }}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          );
        })}
        <text
          x="50%"
          y="48%"
          textAnchor="middle"
          fontSize="19"
          fontWeight="700"
          fill="var(--color-text-primary)"
        >
          {hoveredSeg ? hoveredSeg.value : total}
        </text>
        <text
          x="50%"
          y="63%"
          textAnchor="middle"
          fontSize="10.5"
          fill="var(--color-text-muted)"
        >
          {hoveredSeg ? `${Math.round(((Number(hoveredSeg.value) || 0) / total) * 100)}%` : centerLabel}
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minWidth: 140 }}>
        {segments.map((seg, idx) => {
          const val = Number(seg.value) || 0;
          const pct = Math.round((val / total) * 100);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 12.5,
                fontWeight: hoverIdx === idx ? 600 : 400,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 999,
                    backgroundColor: seg.color || CHART_COLORS.primary,
                  }}
                />
                <span style={{ color: 'var(--color-text-body)' }}>{seg.label}</span>
              </span>
              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                {val} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
