import React from 'react';
import { Printer, Download } from 'lucide-react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { CertificateRenderCard } from './CertificateRenderCard';

export const CertificateDetailModal = ({
  certificate,
  isOpen,
  onClose,
  onDownloadPdf,
  onPrintCertificate,
}) => {
  if (!certificate) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={certificate.certificateTitle || 'Certificate Preview'}
      subtitle={
        certificate.certificateId
          ? `Credential ID: ${certificate.certificateId}`
          : 'Template Preview Mode'
      }
      maxWidth="max-w-4xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] mr-auto"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onPrintCertificate(certificate)}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() => onDownloadPdf(certificate)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Full Rendered Certificate */}
        <CertificateRenderCard certificate={certificate} />

        {/* Structured Credential Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Certificate ID</span>
            <span className="cal-detail-meta-value font-mono">
              {certificate.certificateId || `${certificate.idPrefix || 'CRT-AT'}-PREVIEW`}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Learner</span>
            <span className="cal-detail-meta-value">
              {certificate.learnerName || certificate.sampleLearnerName || '—'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Course</span>
            <span className="cal-detail-meta-value">
              {certificate.courseCode
                ? `${certificate.courseCode}: ${certificate.courseTitle}`
                : certificate.courseTitle || certificate.sampleCourseName || '—'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Organization</span>
            <span className="cal-detail-meta-value">
              {certificate.organizationName || 'Apex Tech Academy'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Completion Date</span>
            <span className="cal-detail-meta-value font-mono">
              {certificate.completionDate || certificate.defaultCompletionDate || '—'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Issue Date</span>
            <span className="cal-detail-meta-value font-mono">
              {certificate.issueDate || 'Preview Only'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Signatory</span>
            <span className="cal-detail-meta-value">
              {certificate.signatoryName || 'Dr. Vikram Sethi'}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Status</span>
            <div>
              <StatusBadge
                status={certificate.status || (certificate.isActive === false ? 'Inactive' : 'Issued')}
                variant={
                  certificate.status === 'Revoked'
                    ? 'error'
                    : certificate.isActive === false
                      ? 'warning'
                      : 'success'
                }
                size="sm"
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
