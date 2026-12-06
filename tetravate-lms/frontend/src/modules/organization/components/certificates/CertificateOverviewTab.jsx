import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
  Search,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

export const CertificateOverviewTab = ({
  kpis,
  templates,
  eligibleLearners,
  issuedCertificates,
  onNavigateTab,
  onViewCertificate,
  onQuickIssue,
  onPreviewTemplate,
  onVerifyLookup,
}) => {
  const [quickVerifyId, setQuickVerifyId] = useState('');
  const [quickVerifyRes, setQuickVerifyRes] = useState(null);

  const activeTemplates = templates.filter((t) => t.isActive).length;
  const issuedTotal = Number(kpis.totalIssued || 0);
  const eligibleTotal = Number(kpis.eligibleLearners || 0);
  const revokedTotal = Number(kpis.revokedCertificates || 0);
  const rawSum = issuedTotal + eligibleTotal + revokedTotal;
  const issuedPct = rawSum > 0 ? Math.round((issuedTotal / rawSum) * 100) : 0;
  const eligiblePct = rawSum > 0 ? Math.round((eligibleTotal / rawSum) * 100) : 0;
  const revokedPct = rawSum > 0 ? Math.max(0, 100 - issuedPct - eligiblePct) : 0;

  const recentIssued = issuedCertificates.slice(0, 4);
  const readyLearners = eligibleLearners.filter((e) => e.status === 'Eligible').slice(0, 4);
  const recentTemplates = templates.slice(0, 3);

  const handleQuickVerify = (e) => {
    e.preventDefault();
    if (!quickVerifyId.trim()) return;
    setQuickVerifyRes(onVerifyLookup(quickVerifyId));
  };

  return (
    <div className="space-y-5">
      {/* Top Split: Issuance Summary + Status Distribution & Demo Verification Lookup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="org-card p-5 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
                Issuance Summary & Status Distribution
              </h3>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                Frontend simulation snapshot across credential states and active template readiness.
              </p>
            </div>
            <span className="pill-badge pill-primary text-[11px]">
              {activeTemplates} Active Templates
            </span>
          </div>

          {/* Segmented Distribution Bar */}
          <div className="space-y-2.5">
            <div className="cert-dist-bar" role="img" aria-label="Certificate status distribution bar">
              {issuedPct > 0 && (
                <div
                  className="cert-dist-segment is-issued"
                  style={{ width: `${issuedPct}%` }}
                  title={`Issued: ${kpis.totalIssued}`}
                />
              )}
              {eligiblePct > 0 && (
                <div
                  className="cert-dist-segment is-pending"
                  style={{ width: `${eligiblePct}%` }}
                  title={`Pending Eligible: ${kpis.eligibleLearners}`}
                />
              )}
              {revokedPct > 0 && (
                <div
                  className="cert-dist-segment is-revoked"
                  style={{ width: `${revokedPct}%` }}
                  title={`Revoked: ${kpis.revokedCertificates}`}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="cert-summary-stat">
                <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
                  <span className="cal-legend-dot" style={{ backgroundColor: 'var(--color-success)' }} />
                  <span>Issued Credentials</span>
                </div>
                <div className="font-display font-bold text-[20px] mt-1 tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
                  {kpis.totalIssued}
                  <span className="text-[12px] font-normal ml-1.5" style={{ color: 'var(--color-text-muted)' }}>
                    ({issuedPct}%)
                  </span>
                </div>
              </div>

              <div className="cert-summary-stat">
                <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
                  <span className="cal-legend-dot" style={{ backgroundColor: 'var(--color-warning)' }} />
                  <span>Awaiting Issuance</span>
                </div>
                <div className="font-display font-bold text-[20px] mt-1 tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
                  {kpis.eligibleLearners}
                  <span className="text-[12px] font-normal ml-1.5" style={{ color: 'var(--color-text-muted)' }}>
                    ({eligiblePct}%)
                  </span>
                </div>
              </div>

              <div className="cert-summary-stat">
                <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
                  <span className="cal-legend-dot" style={{ backgroundColor: 'var(--color-error)' }} />
                  <span>Revoked Records</span>
                </div>
                <div className="font-display font-bold text-[20px] mt-1 tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
                  {kpis.revokedCertificates}
                  <span className="text-[12px] font-normal ml-1.5" style={{ color: 'var(--color-text-muted)' }}>
                    ({revokedPct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <span className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              Demo eligibility rule: Progress ≥ 85% and Final Score ≥ 75%
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('eligible')}
              className="text-[12.5px] font-semibold inline-flex items-center gap-1 hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              <span>Review Eligible Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Instant Demonstration Certificate Lookup */}
        <div className="org-card p-5 lg:col-span-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-[16px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
                <span>Quick Demo Verification</span>
              </h3>
              <span className="pill-badge pill-info text-[10.5px]">Frontend Demo</span>
            </div>
            <p className="text-[12px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
              Lookup any mock certificate ID in current application state (e.g., <code className="font-mono">CRT-AT-1049</code> or <code className="font-mono">CRT-AT-1021</code>).
            </p>
          </div>

          <form onSubmit={handleQuickVerify} className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4"
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                value={quickVerifyId}
                onChange={(e) => setQuickVerifyId(e.target.value)}
                placeholder="Enter Certificate ID..."
                className="input-field h-9 font-mono text-[12.5px]"
                style={{ paddingLeft: '34px' }}
              />
            </div>
            <button type="submit" className="btn-primary h-9 px-3.5 rounded-xl text-[12.5px]">
              Verify
            </button>
          </form>

          {quickVerifyRes ? (
            <div
              className="p-3 rounded-xl border text-[12px]"
              style={{
                backgroundColor:
                  quickVerifyRes.state === 'VALID'
                    ? 'var(--color-success-soft)'
                    : quickVerifyRes.state === 'REVOKED'
                      ? 'var(--color-error-soft)'
                      : 'var(--color-warning-soft)',
                borderColor:
                  quickVerifyRes.state === 'VALID'
                    ? 'var(--color-success-border)'
                    : quickVerifyRes.state === 'REVOKED'
                      ? 'var(--color-error-border)'
                      : 'var(--color-warning-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              {quickVerifyRes.state === 'VALID' && (
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div className="font-bold">Valid Demo Certificate</div>
                    <div className="mt-0.5">
                      {quickVerifyRes.record.learnerName} • {quickVerifyRes.record.courseCode}
                    </div>
                  </div>
                </div>
              )}
              {quickVerifyRes.state === 'REVOKED' && (
                <div className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--color-error)' }} />
                  <div>
                    <div className="font-bold">Revoked Certificate</div>
                    <div className="mt-0.5">
                      {quickVerifyRes.record.learnerName} • Revoked {quickVerifyRes.record.revokedAt || ''}
                    </div>
                  </div>
                </div>
              )}
              {quickVerifyRes.state === 'NOT_FOUND' && (
                <div>
                  <strong>Certificate Not Found</strong> — No record matching <span className="font-mono">{quickVerifyRes.searchedId}</span> in current demo state.
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {issuedCertificates.slice(0, 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setQuickVerifyId(c.certificateId);
                    setQuickVerifyRes(onVerifyLookup(c.certificateId));
                  }}
                  className="btn-secondary h-7 px-2.5 rounded-lg font-mono text-[11px] whitespace-nowrap"
                >
                  {c.certificateId}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3 Balanced Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Certificates */}
        <div className="org-card p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <FileCheck2 className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              <span>Recent Certificates</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('issued')}
              className="text-[12px] font-semibold hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {recentIssued.length === 0 ? (
              <p className="text-[12.5px] py-4" style={{ color: 'var(--color-text-muted)' }}>
                No certificates issued yet. Select an eligible learner to issue a credential.
              </p>
            ) : (
              recentIssued.map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => onViewCertificate(cert)}
                  className="cert-overview-row"
                >
                  <div className="min-w-0 text-left">
                    <div className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                      {cert.learnerName}
                    </div>
                    <div className="text-[11.5px] font-mono truncate" style={{ color: 'var(--color-text-muted)' }}>
                      {cert.certificateId} • {cert.courseCode || cert.courseTitle}
                    </div>
                  </div>
                  <StatusBadge status={cert.status} size="sm" />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Eligible Learners */}
        <div className="org-card p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <Clock className="w-4 h-4" style={{ color: 'var(--color-warning)' }} />
              <span>Eligible Learners</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('eligible')}
              className="text-[12px] font-semibold hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              Open Queue
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {readyLearners.length === 0 ? (
              <p className="text-[12.5px] py-4" style={{ color: 'var(--color-text-muted)' }}>
                All eligible candidates in current state have already been issued certificates.
              </p>
            ) : (
              readyLearners.map((cand) => (
                <div key={cand.id} className="cert-overview-row">
                  <div className="min-w-0 text-left">
                    <div className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                      {cand.learnerName}
                    </div>
                    <div className="text-[11.5px] truncate" style={{ color: 'var(--color-text-muted)' }}>
                      {cand.courseCode || cand.courseTitle} • Score {cand.finalScore ?? cand.progress ?? 0}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickIssue(cand)}
                    className="btn-primary h-7 px-2.5 rounded-lg text-[11.5px]"
                  >
                    Issue
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recently Created Templates */}
        <div className="org-card p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <Award className="w-4 h-4" style={{ color: 'var(--color-success)' }} />
              <span>Recent Templates</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('templates')}
              className="text-[12px] font-semibold hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              Manage
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {recentTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onPreviewTemplate(tpl)}
                className="cert-overview-row"
              >
                <div className="min-w-0 text-left">
                  <div className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                    {tpl.name}
                  </div>
                  <div className="text-[11.5px] truncate" style={{ color: 'var(--color-text-muted)' }}>
                    {tpl.layout || 'Classic Centered'} • {tpl.typography || 'Classic Serif'}
                  </div>
                </div>
                <StatusBadge status={tpl.isActive ? 'Active' : 'Inactive'} size="sm" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
