import { useState, useMemo, useCallback, useEffect } from 'react';
import { organizationApi } from '../services/organizationApi';

export function useCertificateManagement({ orgName = 'Organization', showToast } = {}) {
  const [templates, setTemplates] = useState([]);
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [eligibleLearners, setEligibleLearners] = useState([]);

  const loadData = useCallback(async () => {
    const [certRes, enrollRes] = await Promise.all([
      organizationApi.getCertificates(),
      organizationApi.getEnrollments(),
    ]);

    let certs = [];
    if (certRes.success && certRes.data) {
      certs = (certRes.data.certificates || []).map((c) => ({
        id: c.id,
        certificateId: c.certificateNumber,
        verificationCode: c.verificationCode,
        learnerId: c.userId,
        learnerName: c.learnerName,
        learnerEmail: c.learnerEmail,
        courseId: c.courseId,
        courseTitle: c.courseTitle,
        organizationName: orgName,
        issuedAt: c.issuedAt ? String(c.issuedAt).split('T')[0] : '',
        status: c.status === 'REVOKED' ? 'Revoked' : 'Issued',
      }));
      setIssuedCertificates(certs);

      setTemplates(
        (certRes.data.templates || []).map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description || '',
          templateType: t.templateType || 'COMPLETION',
          organizationName: orgName,
          isActive: t.isActive !== false,
          createdAt: t.createdAt ? String(t.createdAt).split('T')[0] : '',
        }))
      );
    }

    if (enrollRes.success && enrollRes.data?.enrollments) {
      const issuedKeys = new Set(certs.map((c) => `${c.learnerId}:${c.courseId}`));
      setEligibleLearners(
        enrollRes.data.enrollments.map((e) => ({
          id: e.id,
          learnerId: e.userId,
          learnerName: e.learnerName,
          learnerEmail: e.learnerEmail,
          courseId: e.courseId,
          courseTitle: e.courseTitle,
          progress: Number(e.progress || 0),
          status: issuedKeys.has(`${e.userId}:${e.courseId}`) ? 'Issued' : 'Eligible',
          templateId: '',
        }))
      );
    }
  }, [orgName]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const templateUsageMap = useMemo(() => ({}), []);

  const kpis = useMemo(() => {
    const issued = issuedCertificates.filter((c) => c.status === 'Issued').length;
    const revoked = issuedCertificates.filter((c) => c.status === 'Revoked').length;
    const eligible = eligibleLearners.filter((e) => e.status === 'Eligible').length;
    return {
      totalTemplates: templates.length,
      activeTemplates: templates.filter((t) => t.isActive).length,
      totalIssued: issued,
      totalRevoked: revoked,
      eligiblePending: eligible,
    };
  }, [templates, issuedCertificates, eligibleLearners]);

  const createTemplate = useCallback(
    async (payload) => {
      const res = await organizationApi.createTemplate(payload);
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to create template', 'error');
        return null;
      }
      await loadData();
      if (showToast) showToast(`Template "${payload.name}" created`);
      return res.data;
    },
    [loadData, showToast]
  );

  const updateTemplate = useCallback(
    (id, payload) => {
      setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, ...payload, id } : t)));
      if (showToast) showToast(`Template "${payload.name}" updated`);
    },
    [showToast]
  );

  const duplicateTemplate = useCallback(
    (tpl) => createTemplate({ ...tpl, name: `${tpl.name} (Copy)` }),
    [createTemplate]
  );

  const toggleTemplateActive = useCallback(
    (tpl) => {
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? { ...t, isActive: !t.isActive } : t)));
    },
    []
  );

  const deleteTemplate = useCallback(
    async (tpl) => {
      const res = await organizationApi.deleteTemplate(tpl.id);
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to delete template', 'error');
        return false;
      }
      await loadData();
      if (showToast) showToast(`Deleted template "${tpl.name}"`, 'info');
      return true;
    },
    [loadData, showToast]
  );

  const assignCandidateTemplate = useCallback((eligibleId, templateId) => {
    setEligibleLearners((prev) => prev.map((row) => (row.id === eligibleId ? { ...row, templateId } : row)));
  }, []);

  const issueCertificate = useCallback(
    async (candidate) => {
      const res = await organizationApi.issueCertificate({
        userId: candidate.learnerId || candidate.userId,
        courseId: candidate.courseId,
      });
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to issue certificate', 'error');
        return null;
      }
      await loadData();
      if (showToast) showToast(`Certificate issued to ${candidate.learnerName}`);
      return res.data;
    },
    [loadData, showToast]
  );

  const revokeCertificate = useCallback(
    async (cert) => {
      const res = await organizationApi.revokeCertificate(cert.id);
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to revoke certificate', 'error');
        return;
      }
      await loadData();
      if (showToast) showToast(`Certificate ${cert.certificateId} revoked`, 'info');
    },
    [loadData, showToast]
  );

  const verifyCertificateById = useCallback(
    (queryId) => {
      const normalized = String(queryId || '').trim().toUpperCase();
      if (!normalized) return { state: 'EMPTY', record: null };
      const match = issuedCertificates.find(
        (c) =>
          String(c.certificateId || '').toUpperCase() === normalized ||
          String(c.verificationCode || '').toUpperCase() === normalized
      );
      if (!match) return { state: 'NOT_FOUND', record: null, searchedId: queryId.trim() };
      if (match.status === 'Revoked') {
        return { state: 'REVOKED', record: match, searchedId: match.certificateId };
      }
      return { state: 'VALID', record: match, searchedId: match.certificateId };
    },
    [issuedCertificates]
  );

  return {
    templates,
    templateUsageMap,
    eligibleLearners,
    issuedCertificates,
    kpis,
    createTemplate,
    updateTemplate,
    duplicateTemplate,
    toggleTemplateActive,
    deleteTemplate,
    assignCandidateTemplate,
    issueCertificate,
    revokeCertificate,
    verifyCertificateById,
  };
}
