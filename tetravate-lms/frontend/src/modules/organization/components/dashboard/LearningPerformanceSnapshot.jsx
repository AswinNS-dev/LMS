import React from 'react';
import { ShieldCheck, Zap, Activity, Clock, Award, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const LearningPerformanceSnapshot = () => {
  const navigate = useNavigate();

  // Concentric Radial Gauge calculations (box: 130 x 130, center: 65, 65)
  // Outer circle: r=52, circumference = 2 * PI * 52 = 326.726
  // Progress 78% -> offset = 326.726 * (1 - 0.78) = 71.88
  const outerR = 52;
  const outerCircumference = 2 * Math.PI * outerR;
  const outerOffset = outerCircumference * (1 - 0.78);

  // Inner circle: r=38, circumference = 2 * PI * 38 = 238.761
  // Progress 91.4% -> offset = 238.761 * (1 - 0.914) = 20.53
  const innerR = 38;
  const innerCircumference = 2 * Math.PI * innerR;
  const innerOffset = innerCircumference * (1 - 0.914);

  return (
    <div
      className="surface-card p-6"
      style={{
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {/* Subtle Background Accent Gradient */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '360px',
          height: '100%',
          background: 'radial-gradient(ellipse at top right, rgba(37, 99, 235, 0.05), transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Bar: Section Title + Live Tier Badge + Deep Dive Link */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingBottom: '18px',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              backgroundColor: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck style={{ width: '18px', height: '18px' }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2
              className="font-display"
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                lineHeight: 1.25,
                margin: 0,
              }}
            >
              Learning Performance Snapshot
            </h2>
            <p
              style={{
                fontSize: '12px',
                color: 'var(--color-text-muted)',
                margin: '2px 0 0 0',
              }}
            >
              Executive ecosystem health, cohort velocity, and milestone metrics
            </p>
          </div>
        </div>

        <div className="org-snapshot-actions" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 12px', maxWidth: '100%', minWidth: 0 }}>
          <span
            className="pill-success"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '4px 10px',
              borderRadius: '9999px',
              maxWidth: '100%',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-success)',
                boxShadow: '0 0 6px var(--color-success)',
              }}
            />
            Ecosystem Status: Optimal (Tier 1)
          </span>

          <button
            type="button"
            onClick={() => navigate('/organization/reports')}
            className="clickable"
            style={{
              fontSize: '12.5px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--color-primary)',
              background: 'transparent',
              border: 'none',
              padding: '4px 8px',
              cursor: 'pointer',
            }}
          >
            <span>Deep Dive</span>
            <ArrowUpRight style={{ width: '14px', height: '14px' }} />
          </button>
        </div>
      </div>

      {/* Two-Part Layout (36% Radial Gauge Left / 64% Metric Grid Right) */}
      <div className="org-snapshot-container" style={{ marginTop: '20px' }}>
        {/* Left Side (approx 36%): Concentric Radial Gauge & Key-Value Breakdown */}
        <div className="org-snapshot-left">
          {/* Explicit 130x130px Gauge Container */}
          <div
            style={{
              width: '130px',
              height: '130px',
              minWidth: '130px',
              minHeight: '130px',
              position: 'relative',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              width="130"
              height="130"
              viewBox="0 0 130 130"
              style={{
                width: '130px',
                height: '130px',
                transform: 'rotate(-90deg)',
                display: 'block',
              }}
            >
              {/* Outer Track (Progress) */}
              <circle
                cx="65"
                cy="65"
                r={outerR}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="8"
                opacity="0.6"
              />
              {/* Outer Fill (78% Overall Progress) */}
              <circle
                cx="65"
                cy="65"
                r={outerR}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="8"
                strokeDasharray={outerCircumference}
                strokeDashoffset={outerOffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />

              {/* Inner Track (Engagement) */}
              <circle
                cx="65"
                cy="65"
                r={innerR}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="7"
                opacity="0.4"
              />
              {/* Inner Fill (91.4% Engagement) */}
              <circle
                cx="65"
                cy="65"
                r={innerR}
                fill="none"
                stroke="var(--color-success)"
                strokeWidth="7"
                strokeDasharray={innerCircumference}
                strokeDashoffset={innerOffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
            </svg>

            {/* Gauge Center Readout */}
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
                className="font-display"
                style={{
                  fontSize: '22px',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                78%
              </span>
              <span
                style={{
                  fontSize: '9.5px',
                  fontWeight: 700,
                  color: 'var(--color-text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginTop: '4px',
                }}
              >
                Overall
              </span>
            </div>
          </div>

          {/* Clean Key-Value Labels */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              minWidth: 0,
              flex: 1,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-primary)',
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary)',
                  }}
                >
                  78% Overall Progress
                </span>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--color-text-muted)',
                  paddingLeft: '16px',
                  display: 'block',
                  marginTop: '1px',
                }}
              >
                Avg syllabus completion
              </span>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-success)',
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary)',
                  }}
                >
                  91.4% Engagement
                </span>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--color-text-muted)',
                  paddingLeft: '16px',
                  display: 'block',
                  marginTop: '1px',
                }}
              >
                Weekly cohort active rate
              </span>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#0284C7',
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary)',
                  }}
                >
                  78% Syllabus Completion
                </span>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--color-text-muted)',
                  paddingLeft: '16px',
                  display: 'block',
                  marginTop: '1px',
                }}
              >
                On-track benchmark
              </span>
            </div>
          </div>
        </div>

        {/* Right Side (approx 64%): 4 Independent Metric Cards in a 2x2 Grid */}
        <div className="org-snapshot-metric-grid">
          {/* Metric Card 1: Curriculum Health */}
          <div className="org-snapshot-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                Curriculum Health
              </span>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--color-primary-soft)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Zap style={{ width: '15px', height: '15px' }} />
              </div>
            </div>

            <div style={{ margin: '10px 0 8px 0' }}>
              <span
                className="font-display"
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                94%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  flex: 1,
                  height: '6px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--color-border)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: '94%',
                    height: '100%',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--color-primary)',
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--color-success)',
                  whiteSpace: 'nowrap',
                }}
              >
                +2% vs target
              </span>
            </div>
          </div>

          {/* Metric Card 2: Cohort Velocity */}
          <div className="org-snapshot-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                Cohort Velocity
              </span>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--color-success-soft)',
                  color: 'var(--color-success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Activity style={{ width: '15px', height: '15px' }} />
              </div>
            </div>

            <div style={{ margin: '10px 0 8px 0' }}>
              <span
                className="font-display"
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                4.2
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--color-text-muted)',
                  marginLeft: '4px',
                }}
              >
                modules/wk
              </span>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--color-success)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Ahead of schedule (+8%)
            </div>
          </div>

          {/* Metric Card 3: Exam Pass Rate */}
          <div className="org-snapshot-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                Exam Pass Rate
              </span>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--color-warning-soft)',
                  color: 'var(--color-warning)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Award style={{ width: '15px', height: '15px' }} />
              </div>
            </div>

            <div style={{ margin: '10px 0 8px 0' }}>
              <span
                className="font-display"
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                88.6%
              </span>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 500,
                color: 'var(--color-text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Target: 80% passing
            </div>
          </div>

          {/* Metric Card 4: SLA Clearance */}
          <div className="org-snapshot-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                SLA Clearance
              </span>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--color-info-soft, rgba(2, 132, 199, 0.1))',
                  color: 'var(--color-info, #0284C7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Clock style={{ width: '15px', height: '15px' }} />
              </div>
            </div>

            <div style={{ margin: '10px 0 8px 0' }}>
              <span
                className="font-display"
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                2.1
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--color-text-muted)',
                  marginLeft: '4px',
                }}
              >
                hrs
              </span>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--color-success)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Top 5% response time
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearningPerformanceSnapshot;
