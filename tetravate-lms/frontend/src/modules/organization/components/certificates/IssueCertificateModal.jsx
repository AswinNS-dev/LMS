import React, { useState, useEffect } from 'react';
import { Award, Info } from 'lucide-react';
import { Modal } from '../common/Modal';
import { CertificateRenderCard } from './CertificateRenderCard';

export const IssueCertificateModal = ({
  isOpen,
  onClose,
  candidate,
  initialTemplate,
  templates = [],
  onConfirmIssue,
}) => {
  const [selectedTplId, setSelectedTplId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedTplId(initialTemplate?.id || candidate?.templateId || templates[0]?.id || '');
  }, [isOpen, initialTemplate, candidate, templates]);

  if (!candidate) return null;

  const activeTemplate =
    templates.find((t) => t.id === selectedTplId) || initialTemplate || templates[0] || {};

  const previewData = {
    ...activeTemplate,
    learnerName: candidate.learnerName,
    courseCode: candidate.courseCode,
    courseTitle: candidate.courseTitle,
    instructorName: candidate.instructorName || activeTemplate.instructorName,
    completionDate: candidate.completionDate,
    finalScore: candidate.finalScore,
    certificateId: `${activeTemplate.idPrefix || 'CRT-AT'}-${new Date().getFullYear()}-NEW`,
    status: 'Issued',
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Issue Simulated Certificate"
      subtitle="Review learner academic details and confirm demonstration credential generation."
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmIssue(candidate, activeTemplate);
              onClose();
            }}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Award className="w-4 h-4" />
            <span>Confirm Issuance</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="cert-sim-banner">
          <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
          <span>
            This action generates a demonstration certificate in current frontend React state only (no server persistence).
          </span>
        </div>

        {/* Learner / Course / Date / Template Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Learner Name</span>
            <span className="cal-detail-meta-value">{candidate.learnerName}</span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Course</span>
            <span className="cal-detail-meta-value">
              {candidate.courseCode}: {candidate.courseTitle}
            </span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Completion Date</span>
            <span className="cal-detail-meta-value font-mono">{candidate.completionDate}</span>
          </div>
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">Selected Template</span>
            <select
              value={selectedTplId}
              onChange={(e) => setSelectedTplId(e.target.value)}
              className="input-field h-8 text-[12px] mt-0.5 py-0 px-2"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Certificate Preview */}
        <CertificateRenderCard certificate={previewData} />
      </div>
    </Modal>
  );
};
