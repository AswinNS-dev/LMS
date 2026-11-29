import React from 'react';
import * as Icons from 'lucide-react';

export const StatCard = ({
  title,
  value,
  trend,
  trendType = 'positive',
  iconName = 'TrendingUp',
  description,
  onClick,
}) => {
  const IconComponent = Icons[iconName] || Icons.TrendingUp;

  let trendColor = 'var(--color-success)';
  if (trendType === 'negative') trendColor = 'var(--color-error)';
  if (trendType === 'neutral') trendColor = 'var(--color-text-muted)';
  if (trendType === 'primary') trendColor = 'var(--color-primary)';

  return (
    <div
      onClick={onClick}
      className={`org-stat-card ${onClick ? 'clickable' : ''}`}
    >
      <div className="org-stat-header">
        <div style={{ minWidth: 0 }}>
          <span className="org-stat-label">
            {title}
          </span>
          <span className="org-stat-value">
            {value}
          </span>
        </div>
        <div className="org-stat-icon-box">
          <IconComponent style={{ width: '20px', height: '20px', color: 'var(--color-primary)' }} />
        </div>
      </div>

      {(trend || description) && (
        <div className="org-stat-footer">
          {trend && (
            <span style={{ color: trendColor, fontWeight: 600, flexShrink: 0 }}>
              {trend}
            </span>
          )}
          {description && (
            <span
              style={{
                color: 'var(--color-text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                textAlign: 'right',
                minWidth: 0,
              }}
              title={description}
            >
              {description}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;
