import React from 'react';
import * as Icons from 'lucide-react';

export const KpiCard = ({
  title,
  value,
  trend,
  trendType = 'positive',
  iconName = 'TrendingUp',
  sparklineData = [12, 14, 13, 17, 16, 20, 22],
  sparklineColor = '#2563EB',
  onClick,
}) => {
  const IconComponent = Icons[iconName] || Icons.TrendingUp;

  // Fixed, contained sparkline bounds
  const width = 64;
  const height = 22;
  const minVal = Math.min(...sparklineData);
  const maxVal = Math.max(...sparklineData);
  const range = maxVal - minVal || 1;

  const points = sparklineData.map((val, idx) => {
    const x = Math.round((idx / (sparklineData.length - 1)) * (width - 4) + 2);
    const y = Math.round(height - ((val - minVal) / range) * (height - 8) - 4);
    return `${x},${y}`;
  }).join(' ');

  const lastVal = sparklineData[sparklineData.length - 1];
  const lastY = Math.round(height - ((lastVal - minVal) / range) * (height - 8) - 4);

  let badgeClass = 'pill-success';
  if (trendType === 'neutral') badgeClass = 'pill-primary';
  if (trendType === 'warning') badgeClass = 'pill-warning';
  if (trendType === 'negative') badgeClass = 'pill-error';

  return (
    <div
      onClick={onClick}
      className={`surface-card ${onClick ? 'clickable' : ''}`}
      style={{
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: '16px',
        minHeight: '144px',
        minWidth: 0,
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        boxSizing: 'border-box',
      }}
    >
      {/* TOP ROW: Metric label on left, Small icon container on right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          minWidth: 0,
          width: '100%',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--color-text-muted)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
            flex: 1,
          }}
          title={title}
        >
          {title}
        </span>
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '9px',
            backgroundColor: 'var(--color-primary-soft)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <IconComponent style={{ width: '16px', height: '16px' }} />
        </div>
      </div>

      {/* MIDDLE ROW: Large metric value without wrapping */}
      <div style={{ margin: '8px 0', minWidth: 0 }}>
        <div
          className="font-display"
          style={{
            fontSize: '30px',
            fontWeight: 700,
            color: 'var(--color-text-primary)',
            lineHeight: 1.15,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {value}
        </div>
      </div>

      {/* BOTTOM ROW: Compact growth indicator on left, Small sparkline independently on right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          paddingTop: '10px',
          borderTop: '1px solid var(--color-border)',
          minWidth: 0,
          width: '100%',
        }}
      >
        <span
          className={badgeClass}
          style={{
            fontSize: '11px',
            fontWeight: 600,
            padding: '2.5px 8px',
            borderRadius: '9999px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            lineHeight: 1.2,
          }}
        >
          {trend}
        </span>

        {/* Independent, constrained sparkline */}
        <div
          style={{
            width: `${width}px`,
            height: `${height}px`,
            flexShrink: 0,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{ display: 'block', overflow: 'hidden' }}
          >
            <polyline
              fill="none"
              stroke={sparklineColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
            <circle
              cx={width - 2}
              cy={lastY}
              r="2.5"
              fill={sparklineColor}
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default KpiCard;
