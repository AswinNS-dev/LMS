import React, { useState, useId } from 'react';
import { BarChart3 } from 'lucide-react';

export const AnalyticsChartCard = ({
  title,
  subtitle,
  badge,
  icon: Icon = BarChart3,
  children,
  footer,
  isEmpty = false,
  emptyMessage = 'No records found in the selected period.',
  loading = false,
}) => {
  return (
    <div className="org-rep-chart-card">
      <div className="org-rep-chart-header">
        <div className="org-rep-chart-title-wrap">
          <div className="org-rep-chart-title-row">
            <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <h3 className="org-rep-chart-title">{title}</h3>
          </div>
          {subtitle && <p className="org-rep-chart-subtitle">{subtitle}</p>}
        </div>
        {badge && <span className="org-rep-chart-badge">{badge}</span>}
      </div>

      <div className="org-rep-chart-body">
        {loading ? (
          <div className="org-rep-chart-empty">Loading analytics...</div>
        ) : isEmpty ? (
          <div className="org-rep-chart-empty">{emptyMessage}</div>
        ) : (
          children
        )}
      </div>

      {footer && <div className="org-rep-chart-footer">{footer}</div>}
    </div>
  );
};

export const InteractiveLineAreaChart = ({
  points = [],
  valueLabel = 'Count',
  valueSuffix = '',
  color = 'var(--color-primary)',
  onPointClick,
}) => {
  const gradId = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!points.length) return null;

  const svgW = 540;
  const svgH = 210;
  const pad = { top: 20, right: 18, bottom: 30, left: 38 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const rawMax = Math.max(...points.map((p) => Number(p.value || 0)), 1);
  const yMax = rawMax <= 4 ? 4 : Math.ceil(rawMax * 1.2);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? pad.left + plotW / 2
        : pad.left + (idx / (points.length - 1)) * plotW;
    const y = pad.top + plotH - (Number(p.value || 0) / yMax) * plotH;
    return { ...p, x, y, idx };
  });

  const buildPath = (pts) => {
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.max(pad.top, Math.min(pad.top + plotH, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.max(pad.top, Math.min(pad.top + plotH, p2.y - (p3.y - p1.y) / 6));
      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const linePath = buildPath(coords);
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${pad.top + plotH} L ${coords[0].x} ${pad.top + plotH} Z`
      : '';

  const yTicks = [yMax, Math.round(yMax / 2), 0];
  const active = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="org-rep-svg-wrap">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="org-rep-svg" role="img" aria-label={valueLabel}>
        <defs>
          <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Grid lines & Y-axis labels */}
        {yTicks.map((tick, idx) => {
          const y = pad.top + plotH - (tick / yMax) * plotH;
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={y}
                x2={svgW - pad.right}
                y2={y}
                stroke="var(--color-border)"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--color-text-muted)"
                className="font-mono"
              >
                {tick}
                {valueSuffix}
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill={`url(#area-${gradId})`} />}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover vertical hairline */}
        {active && (
          <line
            x1={active.x}
            y1={pad.top}
            x2={active.x}
            y2={pad.top + plotH}
            stroke={color}
            strokeDasharray="3 3"
            strokeOpacity="0.65"
          />
        )}

        {/* X-axis labels & interactive points */}
        {coords.map((pt) => {
          const isHovered = hoveredIdx === pt.idx;
          const showLabel =
            coords.length <= 8 || pt.idx === 0 || pt.idx === coords.length - 1 || pt.idx % 2 === 0;
          return (
            <g
              key={pt.idx}
              style={{ cursor: onPointClick ? 'pointer' : 'default' }}
              onMouseEnter={() => setHoveredIdx(pt.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onPointClick && onPointClick(pt)}
            >
              {/* Invisible wide hit column */}
              <rect
                x={pt.x - 20}
                y={pad.top}
                width="40"
                height={plotH + 24}
                fill="transparent"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6 : 4}
                fill="var(--color-bg-surface)"
                stroke={color}
                strokeWidth={isHovered ? 3 : 2.2}
              />
              {showLabel && (
                <text
                  x={pt.x}
                  y={svgH - 8}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={isHovered ? 'var(--color-text-primary)' : 'var(--color-text-muted)'}
                  fontWeight={isHovered ? '600' : '500'}
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          className="org-rep-tooltip"
          style={{
            left: `${Math.min(82, Math.max(18, (active.x / svgW) * 100))}%`,
            top: `${Math.max(8, (active.y / svgH) * 100 - 16)}%`,
          }}
        >
          <div className="org-rep-tooltip-title">{active.fullLabel || active.label}</div>
          <div className="org-rep-tooltip-val">
            {valueLabel}:{' '}
            <strong>
              {active.value}
              {valueSuffix}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
};

export const InteractiveBarChart = ({
  items = [],
  horizontal = false,
  valueSuffix = '',
  maxDomain,
  activeLabel = null,
  onBarClick,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!items.length) return null;

  const computedMax =
    maxDomain || Math.max(...items.map((i) => Number(i.value || 0)), 1);

  if (horizontal) {
    return (
      <div className="org-rep-hbar-list">
        {items.map((item, idx) => {
          const pct = Math.min(100, Math.round((Number(item.value || 0) / computedMax) * 100));
          const isActive = activeLabel && activeLabel === item.label;
          const isHovered = hoveredIdx === idx;
          const barColor = item.color || 'var(--color-primary)';

          return (
            <div
              key={`${item.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onBarClick && onBarClick(item)}
              className={`org-rep-hbar-item ${onBarClick ? 'clickable' : ''} ${
                isActive ? 'is-active' : ''
              }`}
              title={item.fullName || item.label}
            >
              <div className="org-rep-hbar-meta">
                <span className="org-rep-hbar-label">
                  {item.fullName ? `${item.label} · ${item.fullName}` : item.label}
                </span>
                <span className="org-rep-hbar-value font-mono" style={{ color: barColor }}>
                  {item.value}
                  {valueSuffix}
                  {item.capacity ? ` / ${item.capacity}` : ''}
                </span>
              </div>
              <div className="org-rep-hbar-track">
                <div
                  className="org-rep-hbar-fill"
                  style={{
                    width: `${Math.max(pct, item.value > 0 ? 4 : 0)}%`,
                    backgroundColor: barColor,
                    opacity: hoveredIdx !== null && !isHovered ? 0.65 : 1,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Vertical Bar Chart (SVG + Tooltip)
  const svgW = 540;
  const svgH = 210;
  const pad = { top: 22, right: 16, bottom: 38, left: 38 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;
  const step = plotW / items.length;
  const barW = Math.min(44, Math.max(18, step * 0.56));
  const yMax = maxDomain || (computedMax <= 4 ? 4 : Math.ceil(computedMax * 1.15));
  const yTicks = [yMax, Math.round(yMax / 2), 0];
  const active = hoveredIdx !== null ? items[hoveredIdx] : null;

  return (
    <div className="org-rep-svg-wrap">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="org-rep-svg">
        {yTicks.map((tick, idx) => {
          const y = pad.top + plotH - (tick / yMax) * plotH;
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={y}
                x2={svgW - pad.right}
                y2={y}
                stroke="var(--color-border)"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--color-text-muted)"
                className="font-mono"
              >
                {tick}
                {valueSuffix}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const val = Number(item.value || 0);
          const barH = Math.max(val > 0 ? 4 : 0, (val / yMax) * plotH);
          const x = pad.left + idx * step + (step - barW) / 2;
          const y = pad.top + plotH - barH;
          const isHovered = hoveredIdx === idx;
          const isSelected = activeLabel && activeLabel === item.label;
          const barColor = item.color || 'var(--color-primary)';
          const shortLbl =
            String(item.label).length > 13
              ? `${String(item.label).slice(0, 11)}…`
              : item.label;

          return (
            <g
              key={`${item.label}-${idx}`}
              style={{ cursor: onBarClick ? 'pointer' : 'default' }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onBarClick && onBarClick(item)}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="6"
                fill={barColor}
                opacity={hoveredIdx !== null && !isHovered && !isSelected ? 0.55 : 1}
                stroke={isSelected ? 'var(--color-text-primary)' : 'none'}
                strokeWidth={isSelected ? 1.5 : 0}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="var(--color-text-primary)"
                className="font-mono"
              >
                {val}
                {valueSuffix}
              </text>
              <text
                x={x + barW / 2}
                y={svgH - 12}
                textAnchor="middle"
                fontSize="10.5"
                fill={isHovered || isSelected ? 'var(--color-text-primary)' : 'var(--color-text-muted)'}
                fontWeight={isHovered || isSelected ? '600' : '500'}
              >
                {shortLbl}
              </text>
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          className="org-rep-tooltip"
          style={{
            left: `${Math.min(82, Math.max(18, ((hoveredIdx + 0.5) / items.length) * 100))}%`,
            top: '8%',
          }}
        >
          <div className="org-rep-tooltip-title">{active.fullName || active.label}</div>
          <div className="org-rep-tooltip-val">
            Value:{' '}
            <strong>
              {active.value}
              {valueSuffix}
            </strong>
            {active.coursesCount !== undefined ? ` (${active.coursesCount} courses)` : ''}
            {active.enrolled !== undefined ? ` • ${active.enrolled} enrolled` : ''}
          </div>
        </div>
      )}
    </div>
  );
};

export const InteractiveDonutChart = ({
  segments = [],
  totalLabel = 'Total',
  activeKey = null,
  onSegmentClick,
}) => {
  const [hoveredKey, setHoveredKey] = useState(null);

  const total = segments.reduce((s, seg) => s + Number(seg.value || 0), 0);
  if (total === 0) return null;

  const r = 42;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const computed = segments.map((seg) => {
    const val = Number(seg.value || 0);
    const pct = Math.round((val / total) * 100);
    const dashLen = (val / total) * circ;
    const item = {
      ...seg,
      val,
      pct,
      strokeDasharray: `${dashLen} ${circ}`,
      strokeDashoffset: -offset,
    };
    offset += dashLen;
    return item;
  });

  const focused =
    computed.find((s) => s.key === (hoveredKey || activeKey)) || null;

  return (
    <div className="org-rep-donut-layout">
      <div className="org-rep-donut-ring">
        <svg
          width="116"
          height="116"
          viewBox="0 0 110 110"
          style={{ transform: 'rotate(-90deg)', display: 'block' }}
        >
          <circle
            cx="55"
            cy="55"
            r={r}
            fill="none"
            stroke="var(--color-progress-track, var(--color-border))"
            strokeWidth="11"
          />
          {computed.map((seg) => {
            const isHighlighted = (hoveredKey || activeKey) === seg.key;
            return (
              <circle
                key={seg.key || seg.label}
                cx="55"
                cy="55"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHighlighted ? '13.5' : '11'}
                strokeDasharray={seg.strokeDasharray}
                strokeDashoffset={seg.strokeDashoffset}
                onMouseEnter={() => setHoveredKey(seg.key || seg.label)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => onSegmentClick && onSegmentClick(seg)}
                style={{
                  cursor: onSegmentClick ? 'pointer' : 'default',
                  transition: 'stroke-width 0.18s ease, opacity 0.18s ease',
                  opacity:
                    (hoveredKey || activeKey) && !isHighlighted ? 0.55 : 1,
                }}
              />
            );
          })}
        </svg>
        <div className="org-rep-donut-center">
          <span className="org-rep-donut-count">
            {focused ? focused.val : total}
          </span>
          <span className="org-rep-donut-label">
            {focused ? `${focused.pct}%` : totalLabel}
          </span>
        </div>
      </div>

      <div className="org-rep-donut-legend">
        {computed.map((seg) => {
          const key = seg.key || seg.label;
          const isHighlighted = (hoveredKey || activeKey) === key;
          return (
            <button
              key={key}
              type="button"
              onMouseEnter={() => setHoveredKey(key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onSegmentClick && onSegmentClick(seg)}
              className={`org-rep-legend-item ${isHighlighted ? 'is-active' : ''}`}
            >
              <span className="org-rep-legend-left">
                <span
                  className="org-rep-legend-dot"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="org-rep-legend-name">{seg.label}</span>
              </span>
              <span className="org-rep-legend-nums font-mono">
                <strong>{seg.val}</strong> ({seg.pct}%)
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
