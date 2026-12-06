import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ShieldCheck } from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { CERT_TABS } from '../data/certificateMockData';
import { useCertificateManagement } from '../hooks/useCertificateManagement';
import {
  downloadCertificatePdf,
  printCertificateDocument,
} from '../utils/certificatePdf';
import { CertificateOverviewTab } from '../components/certificates/CertificateOverviewTab';
import { CertificateTemplatesTab } from '../components/certificates/CertificateTemplatesTab';
import { EligibleLearnersTab } from '../components/certificates/EligibleLearnersTab';
import { IssuedCertificatesTab } from '../components/certificates/IssuedCertificatesTab';
import { CertificateTemplateEditorModal } from '../components/certificates/CertificateTemplateEditorModal';
import { IssueCertificateModal } from '../components/certificates/IssueCertificateModal';
import { CertificateDetailModal } from '../components/certificates/CertificateDetailModal';
import { CertificateVerifyModal } from '../components/certificates/CertificateVerifyModal';

export const CertificateManagement = ({ data }) => {
  const navigate = useNavigate();
  const orgName = data?.orgSettings?.name || 'Organization';
  const certState = useCertificateManagement({
    orgName,
    showToast: data?.showToast,
    courses: data?.courses,
    batches: data?.batches,
  });

  const [activeTab, setActiveTab] = useState('overview');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewCertificate, setPreviewCertificate] = useState(null);
  const [issueContext, setIssueContext] = useState(null); // { candidate, template }
  const [verifyModalState, setVerifyModalState] = useState({ open: false, certId: '' });
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [certToRevoke, setCertToRevoke] = useState(null);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setIsEditorOpen(true);
  };

  const openEditTemplate = (tpl) => {
    setEditingTemplate(tpl);
    setIsEditorOpen(true);
  };

  const handleSaveTemplate = (payload) => {
    if (editingTemplate) {
      certState.updateTemplate(editingTemplate.id, payload);
    } else {
      certState.createTemplate(payload);
    }
  };

  const handleViewLearner = (candidate) => {
    if (candidate.learnerDbId) {
      navigate(`/organization/learners/${candidate.learnerDbId}`);
    } else if (data?.showToast) {
      data.showToast(`Selected learner ${candidate.learnerName}`, 'info');
    }
  };

  const handlePreviewCandidate = (candidate, template) => {
    const tpl = template || certState.templates[0] || {};
    setPreviewCertificate({
      ...tpl,
      learnerName: candidate.learnerName,
      courseCode: candidate.courseCode,
      courseTitle: candidate.courseTitle,
      instructorName: candidate.instructorName || tpl.instructorName,
      completionDate: candidate.completionDate,
      finalScore: candidate.finalScore,
      certificateId: `${tpl.idPrefix || 'CRT-AT'}-${new Date().getFullYear()}-PREVIEW`,
      status: candidate.status === 'Issued' ? 'Issued' : undefined,
    });
  };

  const handleDownloadPdf = (cert) => {
    downloadCertificatePdf(cert);
    if (data?.showToast) {
      data.showToast(`Downloaded ${cert.certificateId || 'certificate'}.pdf`);
    }
  };

  const handlePrint = (cert) => {
    printCertificateDocument(cert);
  };

  return (
    <div className="space-y-5 text-left">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Certificate Management
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
            Manage certificate templates, learner achievements and certificate records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVerifyModalState({ open: true, certId: '' })}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] whitespace-nowrap flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <span>Verify Certificate</span>
          </button>

          <button
            type="button"
            onClick={openCreateTemplate}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] whitespace-nowrap flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Create Certificate Template</span>
          </button>
        </div>
      </div>

      {/* Equal-Height KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Certificates Issued"
          value={certState.kpis.totalIssued}
          trend="Active credentials"
          trendType="positive"
          iconName="Award"
          onClick={() => setActiveTab('issued')}
        />
        <StatCard
          title="Eligible Learners"
          value={certState.kpis.eligibleLearners}
          trend="Ready to issue"
          trendType="primary"
          iconName="UserCheck"
          onClick={() => setActiveTab('eligible')}
        />
        <StatCard
          title="Pending Certificates"
          value={certState.kpis.pendingCertificates}
          trend="Queue & evaluation"
          trendType="neutral"
          iconName="Clock"
          onClick={() => setActiveTab('eligible')}
        />
        <StatCard
          title="Revoked Certificates"
          value={certState.kpis.revokedCertificates}
          trend="Withdrawn records"
          trendType={certState.kpis.revokedCertificates > 0 ? 'negative' : 'neutral'}
          iconName="Ban"
          onClick={() => setActiveTab('issued')}
        />
      </div>

      {/* Segmented Navigation Container */}
      <div className="cert-tabs-shell" role="tablist" aria-label="Certificate management sections">
        {CERT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`cert-segmented-tab ${isActive ? 'active' : ''}`}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'overview' && (
        <CertificateOverviewTab
          kpis={certState.kpis}
          templates={certState.templates}
          eligibleLearners={certState.eligibleLearners}
          issuedCertificates={certState.issuedCertificates}
          onNavigateTab={setActiveTab}
          onViewCertificate={setPreviewCertificate}
          onQuickIssue={(cand) => {
            const tpl =
              certState.templates.find((t) => t.id === cand.templateId) ||
              certState.templates[0];
            setIssueContext({ candidate: cand, template: tpl });
          }}
          onPreviewTemplate={setPreviewCertificate}
          onVerifyLookup={certState.verifyCertificateById}
        />
      )}

      {activeTab === 'templates' && (
        <CertificateTemplatesTab
          templates={certState.templates}
          templateUsageMap={certState.templateUsageMap}
          onCreateTemplate={openCreateTemplate}
          onEditTemplate={openEditTemplate}
          onPreviewTemplate={setPreviewCertificate}
          onDuplicateTemplate={certState.duplicateTemplate}
          onToggleActive={certState.toggleTemplateActive}
          onRequestDelete={setTemplateToDelete}
        />
      )}

      {activeTab === 'eligible' && (
        <EligibleLearnersTab
          eligibleLearners={certState.eligibleLearners}
          templates={certState.templates}
          onSelectTemplate={certState.assignCandidateTemplate}
          onViewLearner={handleViewLearner}
          onPreviewCandidate={handlePreviewCandidate}
          onIssueCandidate={(candidate, template) =>
            setIssueContext({ candidate, template })
          }
        />
      )}

      {activeTab === 'issued' && (
        <IssuedCertificatesTab
          issuedCertificates={certState.issuedCertificates}
          onViewCertificate={setPreviewCertificate}
          onDownloadPdf={handleDownloadPdf}
          onVerifyCertificate={(cert) =>
            setVerifyModalState({ open: true, certId: cert.certificateId })
          }
          onRequestRevoke={setCertToRevoke}
        />
      )}

      {/* Template Editor Modal */}
      <CertificateTemplateEditorModal
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingTemplate(null);
        }}
        onSave={handleSaveTemplate}
        editingTemplate={editingTemplate}
        orgName={orgName}
      />

      {/* Simulated Issuance Modal */}
      <IssueCertificateModal
        isOpen={Boolean(issueContext)}
        onClose={() => setIssueContext(null)}
        candidate={issueContext?.candidate}
        initialTemplate={issueContext?.template}
        templates={certState.templates}
        onConfirmIssue={certState.issueCertificate}
      />

      {/* Certificate Details & Preview Modal */}
      <CertificateDetailModal
        certificate={previewCertificate}
        isOpen={Boolean(previewCertificate)}
        onClose={() => setPreviewCertificate(null)}
        onDownloadPdf={handleDownloadPdf}
        onPrintCertificate={handlePrint}
      />

      {/* Certificate Demonstration Verification Modal */}
      <CertificateVerifyModal
        isOpen={verifyModalState.open}
        onClose={() => setVerifyModalState({ open: false, certId: '' })}
        initialCertId={verifyModalState.certId}
        issuedCertificates={certState.issuedCertificates}
        onVerifyLookup={certState.verifyCertificateById}
      />

      {/* Delete Unused Template Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(templateToDelete)}
        onClose={() => setTemplateToDelete(null)}
        onConfirm={() => {
          if (templateToDelete) certState.deleteTemplate(templateToDelete);
        }}
        title="Delete Certificate Template"
        message={
          templateToDelete
            ? `Are you sure you want to delete "${templateToDelete.name}"? This only removes unused templates from frontend state.`
            : ''
        }
        confirmText="Delete Template"
        isDestructive
      />

      {/* Revoke Certificate Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(certToRevoke)}
        onClose={() => setCertToRevoke(null)}
        onConfirm={() => {
          if (certToRevoke) certState.revokeCertificate(certToRevoke);
        }}
        title="Revoke Issued Certificate"
        message={
          certToRevoke
            ? `Revoke certificate ${certToRevoke.certificateId} belonging to ${certToRevoke.learnerName}? Its status will immediately change to Revoked across tables and verification checks.`
            : ''
        }
        confirmText="Revoke Certificate"
        isDestructive
      />
    </div>
  );
};

export default CertificateManagement;
