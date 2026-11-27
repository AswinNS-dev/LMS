import React from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Download, ExternalLink, ShieldCheck } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate, safeResourceUrl } from '../utils/format';

function CertificateCard({ certificate }) {
  const revoked = certificate.status && certificate.status !== 'ISSUED';
  const downloadUrl = revoked ? null : safeResourceUrl(certificate.downloadUrl);

  return (
    <article className={'lr-certificate' + (revoked ? ' is-revoked' : '')}>
      <div className="lr-certificate__inner">
        <div className="lr-certificate__top">
          <span className="lr-certificate__brand">TETRAVATE</span>
          <span className="lr-certificate__seal" aria-hidden="true">
            <Award size={24} />
          </span>
        </div>

        <p className="lr-certificate__eyebrow">Certificate of completion</p>
        <h2 className="lr-certificate__course">{certificate.courseTitle}</h2>
        <p className="lr-certificate__meta">
          {certificate.category || 'General'} · {certificate.instructor || 'Instructor'}
        </p>

        <div className="lr-certificate__divider" aria-hidden="true" />

        <div className="lr-certificate__details">
          <div>
            <span>Certificate number</span>
            <strong>{certificate.certificateNumber}</strong>
          </div>
          <div>
            <span>Issued</span>
            <strong>{formatDate(certificate.issuedAt)}</strong>
          </div>
        </div>

        <div className="lr-certificate__status">
          <StatusBadge variant={revoked ? 'neutral' : 'success'} dot>
            {revoked ? certificate.status : 'Issued'}
          </StatusBadge>
          {!revoked ? (
            <span className="lr-certificate__verified"><ShieldCheck size={13} /> Recorded by your organization</span>
          ) : null}
        </div>

        <div className="lr-certificate__actions">
          <Link className="lr-btn lr-btn--secondary lr-btn--sm" to={'/learner/courses/' + certificate.courseId}>
            <ExternalLink size={15} /> View course
          </Link>
          {downloadUrl ? (
            <a
              className="lr-btn lr-btn--primary lr-btn--sm"
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download size={15} /> Download
            </a>
          ) : (
            <span className="lr-certificate__no-download">
              {revoked ? 'Certificate revoked — download unavailable' : 'No PDF attached'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function CertificatesPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getCertificates(),
    []
  );

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="My Certificates" description="Loading your certificates." />
        <LoadingState label="Loading certificates" rows={4} variant="cards" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="My Certificates" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const certificates = data.certificates || [];
  const issuedCount = certificates.filter((certificate) => certificate.status === 'ISSUED').length;

  return (
    <div className="lr-page">
      <PageHeader
        title="My Certificates"
        description="Certificates are issued automatically when you complete every published lesson in a course."
        actions={<span className="lr-count-pill">{issuedCount} earned</span>}
      />

      <div className="lr-alert lr-alert--info" role="status">
        <ShieldCheck size={18} />
        <div>
          <strong>Issued from your real course completion record.</strong>
          <p>
            A certificate is stored in the LMS with a unique number and issue date. A downloadable PDF appears here
            only if your organization has attached one; this module does not generate fake certificate files.
          </p>
        </div>
      </div>

      {certificates.length ? (
        <div className="lr-certificate-grid">
          {certificates.map((certificate) => (
            <CertificateCard certificate={certificate} key={certificate.id} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Award}
          title="No certificates yet"
          description="Complete all lessons in an enrolled course to earn a certificate. You can track how close you are on the Progress page."
          action={<Link className="lr-btn lr-btn--primary" to="/learner/progress">View my progress</Link>}
        />
      )}

      {certificates.length ? (
        <div className="lr-certificate-note">
          <CheckCircle2 size={16} />
          <p>
            Need a correction? Contact your organization administrator with the certificate number. Certificate
            records are owned by your organization and cannot be edited from the learner workspace.
          </p>
        </div>
      ) : null}
    </div>
  );
}
