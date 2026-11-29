import React, { useState, useRef } from 'react';
import { TrendingUp, Users, ArrowUpRight } from 'lucide-react';
import { ENROLLMENT_TRENDS_BY_TIMEFRAME } from '../../data/dashboardData';

export const EnrollmentTrendsChart = ({ initialTimeframe = '30D' }) => {
  const [timeframe, setTimeframe] = useState(initialTimeframe);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);

  const dataset = ENROLLMENT_TRENDS_BY_TIMEFRAME[timeframe] || ENROLLMENT_TRENDS_BY_TIMEFRAME['30D'];
  const points = dataset.points;

  // Chart dimensions inside SVG viewBox
  const svgWidth = 600;
  const svgHeight = 240;
  const padding = { top: 24, right: 20, bottom: 36, left: 40 };

  const chartW = svgWidth - padding.left - padding.right;
  const chartH = svgHeight - padding.top - padding.bottom;

  const minVal = 0;
  const maxVal = Math.ceil(Math.max(...points.map(p => p.value)) * 1.25) || 50;

  // Calculate coordinates for each point
  const coords = points.map((p, idx) => {
    const x = padding.left + (idx / (points.length - 1)) * chartW;
    const y = padding.top + chartH - ((p.value - minVal) / (maxVal - minVal)) * chartH;
    return { ...p, x, y };
  });

  // Build smooth cubic Bézier curve path
  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return path;
  };

  const linePath = buildSmoothPath(coords);
  const areaPath = coords.length > 0
    ? `${linePath} L ${coords[coords.length - 1].x} ${padding.top + chartH} L ${coords[0].x} ${padding.top + chartH} Z`
    : '';

  // Handle mouse move over SVG
  const handleMouseMove = (e) => {
    if (!svgRef.current || coords.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Convert client coords to SVG viewBox coords
    const scaleX = svgWidth / rect.width;
    const svgMouseX = mouseX * scaleX;

    // Find closest data point
    let closest = coords[0];
    let minDistance = Math.abs(svgMouseX - coords[0].x);

    for (let i = 1; i < coords.length; i++) {
      const dist = Math.abs(svgMouseX - coords[i].x);
      if (dist < minDistance) {
        minDistance = dist;
        closest = coords[i];
      }
    }

    setHoveredPoint(closest);
    setMousePos({ x: mouseX, y: mouseY });
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  // Y-axis ticks
  const yTicks = [
    { label: `${maxVal}`, y: padding.top },
    { label: `${Math.round(maxVal / 2)}`, y: padding.top + chartH / 2 },
    { label: '0', y: padding.top + chartH },
  ];

  return (
    <div className="surface-card p-6 rounded-2xl flex flex-col justify-between h-full relative">
      {/* Header & Timeframe Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <h3 className="font-display font-bold text-[15px] whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>
              Enrollment Velocity &amp; Trajectory
            </h3>
          </div>
          <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--color-text-muted)' }}>
            {dataset.summary}
          </p>
        </div>

        {/* Timeframe Buttons */}
        <div
          className="flex items-center p-0.5 rounded-lg border self-start sm:self-auto shrink-0"
          style={{
            backgroundColor: 'var(--color-bg-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          {['7D', '30D', '90D', '12M'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTimeframe(t);
                setHoveredPoint(null);
              }}
              className="px-2 py-0.5 rounded text-[11px] font-semibold transition-all cursor-pointer"
              style={
                timeframe === t
                  ? {
                      backgroundColor: 'var(--color-bg-surface)',
                      color: 'var(--color-primary)',
                      boxShadow: 'var(--shadow-xs)',
                      border: '1px solid var(--color-primary-border)',
                    }
                  : {
                      color: 'var(--color-text-muted)',
                      border: '1px solid transparent',
                      background: 'transparent',
                    }
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Primary SVG Chart Area */}
      <div className="relative mt-4 flex-1 min-h-[220px]" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-full overflow-visible"
          style={{ display: 'block' }}
        >
          <defs>
            {/* Linear Area Gradient */}
            <linearGradient id="enrollmentAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.32" />
              <stop offset="60%" stopColor="var(--color-primary)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.0" />
            </linearGradient>

            {/* Subtle glow filter */}
            <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="var(--color-primary)" floodOpacity="0.25" />
            </filter>
          </defs>

          {/* Horizontal Gridlines */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padding.left}
                y1={tick.y}
                x2={svgWidth - padding.right}
                y2={tick.y}
                stroke="var(--color-border)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={padding.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="font-mono"
                style={{ fontSize: '10.5px', fill: 'var(--color-text-muted)' }}
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Area Fill */}
          <path d={areaPath} fill="url(#enrollmentAreaGrad)" />

          {/* Primary Curve */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#lineGlow)"
          />

          {/* Data Points */}
          {coords.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint?.date === pt.date ? '5.5' : '3.5'}
              fill="var(--color-bg-surface)"
              stroke="var(--color-primary)"
              strokeWidth={hoveredPoint?.date === pt.date ? '3' : '2'}
              style={{ transition: 'all 0.15s ease' }}
            />
          ))}

          {/* Interactive Hover Crosshair */}
          {hoveredPoint && (
            <g>
              <line
                x1={hoveredPoint.x}
                y1={padding.top}
                x2={hoveredPoint.x}
                y2={padding.top + chartH}
                stroke="var(--color-primary)"
                strokeDasharray="3 3"
                strokeWidth="1.5"
                opacity="0.8"
              />
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.y}
                r="7"
                fill="var(--color-primary)"
                opacity="0.2"
              />
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.y}
                r="4.5"
                fill="var(--color-primary)"
              />
            </g>
          )}

          {/* X-Axis Labels */}
          {coords.map((pt, i) => (
            <text
              key={i}
              x={pt.x}
              y={svgHeight - 10}
              textAnchor="middle"
              className="font-mono"
              style={{
                fontSize: '10.5px',
                fontWeight: hoveredPoint?.date === pt.date ? 700 : 500,
                fill: hoveredPoint?.date === pt.date ? 'var(--color-primary)' : 'var(--color-text-muted)',
                transition: 'fill 0.15s ease',
              }}
            >
              {pt.date}
            </text>
          ))}
        </svg>

        {/* Floating Tooltip HTML Overlay */}
        {hoveredPoint && (
          <div
            className="absolute pointer-events-none rounded-xl border p-2.5 shadow-xl transition-all"
            style={{
              left: `${mousePos.x}px`,
              top: `${Math.max(10, mousePos.y - 70)}px`,
              transform: 'translate(-50%, -100%)',
              backgroundColor: 'var(--color-bg-surface)',
              borderColor: 'var(--color-border)',
              zIndex: 30,
              minWidth: '130px',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div className="text-[11px] font-semibold" style={{ color: 'var(--color-text-muted)' }}>
              {hoveredPoint.label || hoveredPoint.date}
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-display font-bold text-[18px]" style={{ color: 'var(--color-text-primary)' }}>
                {hoveredPoint.value}
              </span>
              <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                learners
              </span>
            </div>
            <div className="text-[10.5px] font-semibold mt-1" style={{ color: 'var(--color-success)' }}>
              {hoveredPoint.growth}
            </div>
          </div>
        )}
      </div>

      {/* Chart Footer Indicator */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t text-[12px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          Continuous trendline computed from active cohort enrollment events
        </span>
        <span className="font-mono text-[11px] font-semibold flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
          <span>Telemetry Live</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
        </span>
      </div>
    </div>
  );
};

export default EnrollmentTrendsChart;
