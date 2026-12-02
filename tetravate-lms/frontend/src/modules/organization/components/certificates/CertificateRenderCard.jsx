import React from 'react';
import { Award, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import {
  getBackgroundConfig,
  getTypographyConfig,
} from '../../data/certificateMockData';

const LogoEmblem = ({ logoPreset, logoUrl, organizationName, frameOuter, badgeBg }) => {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={organizationName || 'Organization Logo'}
        className="cert-doc-custom-logo"
      />
    );
  }

  const initials = (organizationName || 'Apex Tech Academy')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className="cert-doc-emblem"
      style={{
        backgroundColor: badgeBg,
        color: frameOuter,
        borderColor: frameOuter,
      }}
    >
      {logoPreset === 'shield' ? (
        <ShieldCheck className="w-5 h-5" />
      ) : logoPreset === 'minimal' ? (
        <span className="font-mono font-bold text-[13px]">{initials}</span>
      ) : (
        <Award className="w-5 h-5" />
      )}
    </div>
  );
};

export const CertificateRenderCard = ({
  certificate = {},
  compact = false,
}) => {
  const bg = getBackgroundConfig(certificate.backgroundId);
  const typo = getTypographyConfig(certificate.typography);
  const layout = certificate.layout || 'Classic Centered';
  const isRevoked = certificate.status === 'Revoked';

  const orgName = certificate.organizationName || 'Apex Tech Academy';
  const certTitle = certificate.certificateTitle || 'Certificate of Completion';
  const learnerName = certificate.learnerName || certificate.sampleLearnerName || 'Aarav Nair';
  const courseTitle =
    certificate.courseCode && certificate.courseTitle
      ? `${certificate.courseCode}: ${certificate.courseTitle}`
      : certificate.courseTitle || certificate.sampleCourseName || 'Distributed Cloud & AI Systems';
  const instructorName = certificate.instructorName || 'Dr. Vikram Sethi';
  const completionDate = certificate.completionDate || certificate.defaultCompletionDate || '2026-11-28';
  const certId =
    certificate.certificateId ||
    `${certificate.idPrefix || 'CRT-AT'}-${new Date().getFullYear()}-DEMO`;
  const signatoryName = certificate.signatoryName || 'Dr. Vikram Sethi';
  const signatoryDesignation = certificate.signatoryDesignation || 'Dean of Engineering';

  const layoutClass =
    layout === 'Executive Split'
      ? 'is-split'
      : layout === 'Modern Left-Border'
        ? 'is-left-border'
        : 'is-centered';

  return (
    <div
      className={`cert-doc-frame ${layoutClass} ${compact ? 'is-compact' : ''}`}
      style={{
        backgroundColor: bg.bg,
        borderColor: bg.frameOuter,
        color: bg.bodyColor,
      }}
    >
      {/* Inner accent frame */}
      {layout === 'Modern Left-Border' ? (
        <div
          className="cert-doc-left-stripe"
          style={{ backgroundColor: bg.frameOuter, borderRightColor: bg.frameInner }}
        />
      ) : (
        <div
          className="cert-doc-inner-border"
          style={{ borderColor: bg.frameInner }}
        />
      )}

      {/* Revoked Overlay Watermark */}
      {isRevoked && (
        <div className="cert-doc-revoked-stamp">
          <XCircle className="w-4 h-4" />
          <span>REVOKED</span>
        </div>
      )}

      <div className="cert-doc-content">
        {/* Top Organization Header */}
        <div className="cert-doc-header">
          <div className="flex items-center gap-2.5">
            <LogoEmblem
              logoPreset={certificate.logoPreset}
              logoUrl={certificate.logoUrl}
              organizationName={orgName}
              frameOuter={bg.frameOuter}
              badgeBg={bg.badgeBg}
            />
            <div className="text-left">
              <div
                className="text-[12px] font-bold uppercase tracking-widest"
                style={{ color: bg.frameOuter }}
              >
                {orgName}
              </div>
              {!compact && (
                <div className="text-[10px] tracking-wider uppercase" style={{ color: bg.mutedColor }}>
                  TETRAVATE LMS • ACADEMIC CREDENTIAL (DEMO)
                </div>
              )}
            </div>
          </div>

          {!compact && (
            <span
              className="cert-doc-status-chip"
              style={{
                backgroundColor: bg.badgeBg,
                color: bg.badgeText,
              }}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>{isRevoked ? 'Revoked' : 'Verified Credential'}</span>
            </span>
          )}
        </div>

        {/* Title & Award Body */}
        <div className="cert-doc-main">
          <div
            className="cert-doc-heading"
            style={{ fontFamily: typo.displayFont, color: bg.headingColor }}
          >
            {certTitle}
          </div>

          <p className="cert-doc-subtitle" style={{ color: bg.mutedColor }}>
            This credential is proudly conferred upon
          </p>

          <div
            className="cert-doc-learner"
            style={{ fontFamily: typo.displayFont, color: bg.frameOuter }}
          >
            {learnerName}
          </div>

          <p className="cert-doc-body" style={{ color: bg.bodyColor }}>
            in recognition of successful completion and assessed mastery of
          </p>

          <div
            className="cert-doc-course"
            style={{ fontFamily: typo.displayFont, color: bg.headingColor }}
          >
            {courseTitle}
          </div>

          {!compact && (
            <div className="cert-doc-meta-row" style={{ color: bg.mutedColor }}>
              <span>Lead Instructor: <strong style={{ color: bg.bodyColor }}>{instructorName}</strong></span>
              <span>•</span>
              <span>Completed: <strong style={{ color: bg.bodyColor }}>{completionDate}</strong></span>
              {certificate.finalScore !== undefined && certificate.finalScore !== null && (
                <>
                  <span>•</span>
                  <span>Final Score: <strong style={{ color: bg.bodyColor }}>{certificate.finalScore}%</strong></span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Signature & ID Row */}
        <div className="cert-doc-footer" style={{ borderTopColor: bg.frameInner }}>
          <div className="cert-doc-sig-block">
            <div
              className="cert-doc-sig-name"
              style={{ fontFamily: typo.displayFont, color: bg.headingColor }}
            >
              {signatoryName}
            </div>
            <div className="cert-doc-sig-role" style={{ color: bg.mutedColor }}>
              {signatoryDesignation}
            </div>
          </div>

          <div
            className="cert-doc-seal"
            style={{
              backgroundColor: bg.badgeBg,
              color: bg.badgeText,
              borderColor: bg.frameInner,
            }}
          >
            <Award className="w-4 h-4" />
          </div>

          <div className="cert-doc-id-block">
            <div className="font-mono font-bold text-[11.5px]" style={{ color: bg.headingColor }}>
              {certId}
            </div>
            <div className="text-[10.5px]" style={{ color: bg.mutedColor }}>
              Completion: {completionDate}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
