import { useState, useMemo, useCallback, useEffect } from 'react';
import { organizationApi } from '../services/organizationApi';

function parseTemplateData(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function useCertificateManagement(arg1, arg2, arg3) {
  const opts =
    arg1 && typeof arg1 === 'object' && !Array.isArray(arg1)
      ? arg1
      : { showToast: arg1, orgName: arg2, ...(arg3 || {}) };

  const orgName = opts.orgName || 'Organization';
  const showToast = opts.showToast;
  const externalCourses = Array.isArray(opts.courses) ? opts.courses : [];
  const externalBatches = Array.isArray(opts.batches) ? opts.batches : [];

  const [templates, setTemplates] = useState([]);
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [eligibleLearners, setEligibleLearners] = useState([]);

  const loadData = useCallback(async () => {
    const [certRes, enrollRes, coursesRes, batchesRes] = await Promise.all([
      organizationApi.getCertificates(),
      organizationApi.getEnrollments(),
      externalCourses.length > 0 ? Promise.resolve(null) : organizationApi.getCourses(),
      externalBatches.length > 0 ? Promise.resolve(null) : organizationApi.getBatches(),
    ]);

    const courseList =
      externalCourses.length > 0
        ? externalCourses
        : (coursesRes?.data?.courses || []).map((c) => ({
            id: c.id,
            code: c.courseCode || `CRS-${String(c.id).slice(0, 4).toUpperCase()}`,
            title: c.title,
            instructor: c.instructor || 'Faculty Instructor',
          }));

    const batchList =
      externalBatches.length > 0
        ? externalBatches
        : (batchesRes?.data?.batches || []).map((b) => ({
            id: b.id,
            name: b.name,
            courseId: b.courseId || '',
          }));

    const findCourse = (courseId) => courseList.find((c) => c.id === courseId);
    const findBatch = (courseId) => batchList.find((b) => b.courseId === courseId);

    let mappedTemplates = [];
    if (certRes.success && certRes.data) {
      mappedTemplates = (certRes.data.templates || []).map((t) => {
        const td = parseTemplateData(t.templateData);
        return {
          id: t.id,
          name: t.name,
          description: t.description || '',
          templateType: t.templateType || 'COMPLETION',
          certificateTitle: td.certificateTitle || 'Certificate of Completion',
          organizationName: td.organizationName || orgName,
          sampleCourseName: td.sampleCourseName || courseList[0]?.title || 'Full Stack Enterprise Architecture',
          sampleLearnerName: td.sampleLearnerName || 'Alex Morgan',
          instructorName: td.instructorName || 'Irene Thornton',
          defaultCompletionDate: td.defaultCompletionDate || new Date().toISOString().split('T')[0],
          idPrefix: td.idPrefix || 'CERT',
          signatoryName: td.signatoryName || 'Alice Admin',
          signatoryDesignation: td.signatoryDesignation || 'Organization Administrator',
          logoPreset: td.logoPreset || 'crest',
          logoUrl: td.logoUrl || '',
          backgroundId: td.backgroundId || 'cobalt-executive',
          typography: td.typography || 'Classic Serif',
          layout: td.layout || 'Classic Centered',
          isDefault: Boolean(t.isDefault),
          isActive: t.isActive !== false,
          createdAt: t.createdAt ? String(t.createdAt).split('T')[0] : '',
        };
      });
      setTemplates(mappedTemplates);
    }

    const defaultTpl = mappedTemplates.find((t) => t.isActive) || mappedTemplates[0] || {
      id: '',
      name: 'Default Course Certificate',
      certificateTitle: 'Certificate of Completion',
      signatoryName: 'Alice Admin',
      signatoryDesignation: 'Organization Administrator',
      backgroundId: 'cobalt-executive',
      typography: 'Classic Serif',
      layout: 'Classic Centered',
      logoPreset: 'crest',
    };

    let certs = [];
    if (certRes.success && certRes.data) {
      certs = (certRes.data.certificates || []).map((c) => {
        const course = findCourse(c.courseId);
        const batch = findBatch(c.courseId);
        const issuedIso = c.issuedAt ? String(c.issuedAt).split('T')[0] : '';
        return {
          id: c.id,
          certificateId: c.certificateNumber,
          verificationCode: c.verificationCode,
          userId: c.userId,
          learnerDbId: c.userId,
          learnerId: `LRN-${String(c.userId).slice(0, 6).toUpperCase()}`,
          learnerName: c.learnerName,
          learnerEmail: c.learnerEmail,
          courseId: c.courseId,
          courseCode: course?.code || `CRS-${String(c.courseId || '').slice(0, 4).toUpperCase()}`,
          courseTitle: c.courseTitle,
          batchName: batch?.name || 'General Cohort',
          instructorName: course?.instructor || 'Faculty Instructor',
          organizationName: orgName,
          completionDate: issuedIso,
          issueDate: issuedIso,
          issuedAt: issuedIso,
          templateId: defaultTpl.id,
          templateName: defaultTpl.name,
          certificateTitle: defaultTpl.certificateTitle,
          signatoryName: defaultTpl.signatoryName,
          signatoryDesignation: defaultTpl.signatoryDesignation,
          backgroundId: defaultTpl.backgroundId,
          typography: defaultTpl.typography,
          layout: defaultTpl.layout,
          logoPreset: defaultTpl.logoPreset,
          status: c.status === 'REVOKED' ? 'Revoked' : 'Issued',
        };
      });
      setIssuedCertificates(certs);
    }

    if (enrollRes.success && enrollRes.data?.enrollments) {
      const issuedKeys = new Set(certs.filter((c) => c.status === 'Issued').map((c) => `${c.userId}:${c.courseId}`));
      setEligibleLearners(
        enrollRes.data.enrollments
          .filter((e) => e.status !== 'REMOVED')
          .map((e) => {
            const course = findCourse(e.courseId);
            const batch = findBatch(e.courseId);
            const prog = Math.round(Number(e.progress || 0));
            const enrolledIso = e.enrolledAt ? String(e.enrolledAt).split('T')[0] : '';
            const isIssued = issuedKeys.has(`${e.userId}:${e.courseId}`);
            return {
              id: e.id,
              userId: e.userId,
              learnerDbId: e.userId,
              learnerId: `LRN-${String(e.userId).slice(0, 6).toUpperCase()}`,
              learnerName: e.learnerName,
              learnerEmail: e.learnerEmail,
              courseId: e.courseId,
              courseCode: course?.code || `CRS-${String(e.courseId || '').slice(0, 4).toUpperCase()}`,
              courseTitle: e.courseTitle,
              batchName: batch?.name || 'General Cohort',
              instructorName: course?.instructor || 'Faculty Instructor',
              completionDate: enrolledIso,
              progress: prog,
              finalScore: prog,
              status: isIssued ? 'Issued' : e.status === 'PENDING' ? 'Pending Evaluation' : 'Eligible',
              templateId: defaultTpl.id,
            };
          })
      );
    }
  }, [orgName, externalCourses, externalBatches]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const templateUsageMap = useMemo(() => {
    const counts = {};
    for (const c of issuedCertificates) {
      if (c.templateId) counts[c.templateId] = (counts[c.templateId] || 0) + 1;
    }
    return counts;
  }, [issuedCertificates]);

  const kpis = useMemo(() => {
    const issued = issuedCertificates.filter((c) => c.status === 'Issued').length;
    const revoked = issuedCertificates.filter((c) => c.status === 'Revoked').length;
    const eligible = eligibleLearners.filter((e) => e.status === 'Eligible').length;
    const pendingEval = eligibleLearners.filter((e) => e.status === 'Pending Evaluation').length;
    return {
      totalTemplates: templates.length,
      activeTemplates: templates.filter((t) => t.isActive).length,
      totalIssued: issued,
      eligibleLearners: eligible,
      pendingCertificates: eligible + pendingEval,
      revokedCertificates: revoked,
      totalRevoked: revoked,
      eligiblePending: eligible,
    };
  }, [templates, issuedCertificates, eligibleLearners]);

  const createTemplate = useCallback(
    async (payload) => {
      const apiPayload = {
        name: payload.name,
        description: payload.description || payload.certificateTitle || '',
        templateType: payload.templateType || 'COMPLETION',
        templateData: {
          certificateTitle: payload.certificateTitle,
          organizationName: payload.organizationName,
          sampleCourseName: payload.sampleCourseName,
          sampleLearnerName: payload.sampleLearnerName,
          instructorName: payload.instructorName,
          defaultCompletionDate: payload.defaultCompletionDate,
          idPrefix: payload.idPrefix,
          signatoryName: payload.signatoryName,
          signatoryDesignation: payload.signatoryDesignation,
          logoPreset: payload.logoPreset,
          logoUrl: payload.logoUrl,
          backgroundId: payload.backgroundId,
          typography: payload.typography,
          layout: payload.layout,
        },
      };
      const res = await organizationApi.createTemplate(apiPayload);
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
      if (showToast) {
        showToast(`Template "${tpl.name}" ${tpl.isActive ? 'deactivated' : 'activated'}`, 'info');
      }
    },
    [showToast]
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
        userId: candidate.userId || candidate.learnerDbId || candidate.learnerId,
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
