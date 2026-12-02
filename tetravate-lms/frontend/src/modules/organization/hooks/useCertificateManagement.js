import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  CERT_STORAGE_KEYS,
  INITIAL_CERTIFICATE_TEMPLATES,
  INITIAL_ELIGIBLE_LEARNERS,
  INITIAL_ISSUED_CERTIFICATES,
} from '../data/certificateMockData';

const loadFromStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
};

export function useCertificateManagement(showToast, orgName = 'Apex Tech Academy') {
  const [templates, setTemplates] = useState(() =>
    loadFromStorage(CERT_STORAGE_KEYS.TEMPLATES, INITIAL_CERTIFICATE_TEMPLATES)
  );
  const [eligibleLearners, setEligibleLearners] = useState(() =>
    loadFromStorage(CERT_STORAGE_KEYS.ELIGIBLE, INITIAL_ELIGIBLE_LEARNERS)
  );
  const [issuedCertificates, setIssuedCertificates] = useState(() =>
    loadFromStorage(CERT_STORAGE_KEYS.ISSUED, INITIAL_ISSUED_CERTIFICATES)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CERT_STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
      window.localStorage.setItem(CERT_STORAGE_KEYS.ELIGIBLE, JSON.stringify(eligibleLearners));
      window.localStorage.setItem(CERT_STORAGE_KEYS.ISSUED, JSON.stringify(issuedCertificates));
    } catch {
      // ignore storage quota errors
    }
  }, [templates, eligibleLearners, issuedCertificates]);

  const templateUsageMap = useMemo(() => {
    const counts = {};
    for (const c of issuedCertificates) {
      if (c.templateId) counts[c.templateId] = (counts[c.templateId] || 0) + 1;
    }
    return counts;
  }, [issuedCertificates]);

  const kpis = useMemo(() => {
    const issuedCount = issuedCertificates.filter((c) => c.status === 'Issued').length;
    const revokedCount = issuedCertificates.filter((c) => c.status === 'Revoked').length;
    const eligibleCount = eligibleLearners.filter((e) => e.status === 'Eligible').length;
    const pendingCount = eligibleLearners.filter(
      (e) => e.status === 'Eligible' || e.status === 'Pending Evaluation'
    ).length;

    return {
      totalIssued: issuedCount,
      eligibleLearners: eligibleCount,
      pendingCertificates: pendingCount,
      revokedCertificates: revokedCount,
      totalRecords: issuedCertificates.length,
    };
  }, [issuedCertificates, eligibleLearners]);

  // --- Template Operations ---
  const createTemplate = useCallback(
    (payload) => {
      const next = {
        ...payload,
        id: `tpl-${Date.now()}`,
        organizationName: payload.organizationName || orgName,
        isActive: payload.isActive !== undefined ? payload.isActive : true,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setTemplates((prev) => [next, ...prev]);
      if (showToast) showToast(`Template "${next.name}" created`);
      return next;
    },
    [orgName, showToast]
  );

  const updateTemplate = useCallback(
    (id, payload) => {
      setTemplates((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...payload, id } : t))
      );
      if (showToast) showToast(`Template "${payload.name}" updated`);
    },
    [showToast]
  );

  const duplicateTemplate = useCallback(
    (tpl) => {
      const copy = {
        ...tpl,
        id: `tpl-${Date.now()}`,
        name: `${tpl.name} (Copy)`,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setTemplates((prev) => [copy, ...prev]);
      if (showToast) showToast(`Duplicated "${tpl.name}"`);
      return copy;
    },
    [showToast]
  );

  const toggleTemplateActive = useCallback(
    (tpl) => {
      setTemplates((prev) =>
        prev.map((t) => (t.id === tpl.id ? { ...t, isActive: !t.isActive } : t))
      );
      if (showToast) {
        showToast(
          `Template "${tpl.name}" ${tpl.isActive ? 'deactivated' : 'activated'}`,
          'info'
        );
      }
    },
    [showToast]
  );

  const deleteTemplate = useCallback(
    (tpl) => {
      const usedCount = templateUsageMap[tpl.id] || 0;
      if (usedCount > 0) {
        if (showToast) {
          showToast(
            `Cannot delete "${tpl.name}" because ${usedCount} issued certificate(s) reference it.`,
            'error'
          );
        }
        return false;
      }
      setTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
      if (showToast) showToast(`Deleted unused template "${tpl.name}"`, 'info');
      return true;
    },
    [templateUsageMap, showToast]
  );

  // --- Eligibility & Simulated Issuance ---
  const assignCandidateTemplate = useCallback((eligibleId, templateId) => {
    setEligibleLearners((prev) =>
      prev.map((row) => (row.id === eligibleId ? { ...row, templateId } : row))
    );
  }, []);

  const issueCertificate = useCallback(
    (candidate, template) => {
      const existingActive = issuedCertificates.find(
        (c) =>
          c.learnerId === candidate.learnerId &&
          c.courseCode === candidate.courseCode &&
          c.status === 'Issued'
      );
      if (existingActive) {
        if (showToast) {
          showToast(
            `${candidate.learnerName} already holds active certificate ${existingActive.certificateId} for ${candidate.courseCode}.`,
            'error'
          );
        }
        return null;
      }

      const tpl = template || templates.find((t) => t.id === candidate.templateId) || templates[0];
      const prefix = tpl?.idPrefix || 'CRT-AT';
      const suffix = String(Math.floor(1000 + (Date.now() % 9000)));
      const newCertId = `${prefix}-${new Date().getFullYear()}-${suffix}`;
      const todayIso = new Date().toISOString().split('T')[0];

      const newRecord = {
        id: `cert-${Date.now()}`,
        certificateId: newCertId,
        learnerDbId: candidate.learnerDbId,
        learnerName: candidate.learnerName,
        learnerId: candidate.learnerId,
        courseCode: candidate.courseCode,
        courseTitle: candidate.courseTitle,
        batchName: candidate.batchName,
        instructorName: candidate.instructorName || tpl?.instructorName || 'Faculty Instructor',
        organizationName: tpl?.organizationName || orgName,
        completionDate: candidate.completionDate || todayIso,
        issueDate: todayIso,
        finalScore: candidate.finalScore,
        templateId: tpl?.id || '',
        templateName: tpl?.name || 'Standard Certificate',
        certificateTitle: tpl?.certificateTitle || 'Certificate of Completion',
        signatoryName: tpl?.signatoryName || 'Dr. Vikram Sethi',
        signatoryDesignation: tpl?.signatoryDesignation || 'Dean of Engineering',
        backgroundId: tpl?.backgroundId || 'cobalt-executive',
        typography: tpl?.typography || 'Classic Serif',
        layout: tpl?.layout || 'Classic Centered',
        logoPreset: tpl?.logoPreset || 'crest',
        logoUrl: tpl?.logoUrl || '',
        status: 'Issued',
        isSimulatedDemo: true,
      };

      setIssuedCertificates((prev) => [newRecord, ...prev]);
      setEligibleLearners((prev) =>
        prev.map((row) =>
          row.id === candidate.id
            ? {
                ...row,
                status: 'Issued',
                templateId: newRecord.templateId,
                ruleNote: `Issued ${newCertId} (frontend demo)`,
              }
            : row
        )
      );

      if (showToast) {
        showToast(`Issued demo certificate ${newCertId} to ${candidate.learnerName}`);
      }
      return newRecord;
    },
    [issuedCertificates, templates, orgName, showToast]
  );

  const revokeCertificate = useCallback(
    (cert, reason = 'Administrative revocation (frontend demonstration)') => {
      const todayIso = new Date().toISOString().split('T')[0];
      setIssuedCertificates((prev) =>
        prev.map((c) =>
          c.id === cert.id
            ? { ...c, status: 'Revoked', revokedAt: todayIso, revokeReason: reason }
            : c
        )
      );
      if (showToast) {
        showToast(`Certificate ${cert.certificateId} has been revoked`, 'info');
      }
    },
    [showToast]
  );

  const verifyCertificateById = useCallback(
    (queryId) => {
      const normalized = String(queryId || '').trim().toUpperCase();
      if (!normalized) return { state: 'EMPTY', record: null };
      const match = issuedCertificates.find(
        (c) => String(c.certificateId || '').toUpperCase() === normalized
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
