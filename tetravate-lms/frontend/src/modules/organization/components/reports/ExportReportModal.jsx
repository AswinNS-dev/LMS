import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { exportToCsv } from '../../utils/exportCsv';
import { Download, FileSpreadsheet, FileJson, Info } from 'lucide-react';

export const ExportReportModal = ({
  isOpen,
  onClose,
  activeTab = 'executive',
  rangeId = '30d',
  dateLabel = 'Last 30 Days',
  organizationName = 'Organization',
  model,
  customExportOverride = null,
  onExportComplete,
}) => {
  const [datasetKey, setDatasetKey] = useState(activeTab);
  const [format, setFormat] = useState('csv');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDatasetKey(customExportOverride?.key || activeTab);
    }
  }, [isOpen, activeTab, customExportOverride]);

  const buildDataset = (key) => {
    if (customExportOverride && customExportOverride.key === key) {
      return customExportOverride.rows;
    }
    if (!model) return [];

    if (key === 'learners') {
      return model.learners.rows.map((l) => ({
        LearnerID: l.learnerId,
        Name: l.name,
        Email: l.email,
        Department: l.dept,
        EnrolledCourses: l.coursesCount,
        LearningProgress: `${l.progressAvg}%`,
        AssessmentsInWindow: l.assessmentsCompleted,
        AverageScore: l.avgScore !== null ? `${l.avgScore}%` : 'N/A',
        LastActivity: l.lastActivity,
        Status: l.status,
      }));
    }
    if (key === 'courses' || key === 'executive') {
      return model.courses.rows.map((c) => ({
        Code: c.code,
        CourseName: c.title,
        Category: c.category,
        Instructor: c.instructor,
        TotalEnrollments: c.enrolled,
        CompletionRate: `${c.completion}%`,
        AvgScore: c.avgScore !== null ? `${c.avgScore}%` : 'N/A',
        Status: c.status,
      }));
    }
    if (key === 'instructors') {
      return model.instructors.rows.map((i) => ({
        Instructor: i.name,
        Email: i.email,
        Department: i.dept,
        AssignedCourses: i.assignedCoursesCount,
        AssignedBatches: i.assignedBatchesCount,
        LearnersManaged: i.learnersManaged,
        CompletionRate: `${i.completionRate}%`,
        Workload: `${i.workload}%`,
        Status: i.status,
      }));
    }
    if (key === 'enrollments') {
      return model.enrollments.rows.map((e) => ({
        Learner: e.learnerName,
        Email: e.email,
        Course: e.courseLabel,
        Batch: e.batchName,
        EnrollmentDate: e.enrolledDate,
        Deadline: e.deadline,
        Progress: `${e.progress}%`,
        Status: e.status,
      }));
    }
    if (key === 'completion') {
      return model.completion.rows.map((r) => ({
        Learner: r.learnerName,
        Department: r.dept,
        CourseCode: r.courseCode,
        CourseTitle: r.courseTitle,
        Date: r.date,
        Progress: `${r.progress}%`,
        FinalScore: r.finalScore !== null ? `${r.finalScore}%` : 'N/A',
        CertificateStatus: r.certificateStatus,
        CourseStatus: r.courseStatus,
      }));
    }
    return [];
  };

  const previewRows = buildDataset(datasetKey);

  const handleExport = () => {
    if (exporting) return;
    if (!previewRows.length) {
      if (onExportComplete) {
        onExportComplete('No records match the current report filters to export.', 'warning');
      }
      return;
    }

    setExporting(true);
    try {
      const slugOrg = String(organizationName || 'org')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      const today = new Date().toISOString().split('T')[0];
      const filename = `tetravate_${slugOrg}_${datasetKey}_${rangeId}_${today}`;

      if (format === 'csv') {
        exportToCsv(previewRows, filename);
      } else {
        const payload = {
          organization: organizationName,
          report: datasetKey,
          dateRange: dateLabel,
          exportedAt: new Date().toISOString(),
          totalRecords: previewRows.length,
          records: previewRows,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: 'application/json;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      if (onExportComplete) {
        onExportComplete(
          `Exported ${previewRows.length} ${datasetKey} records (${format.toUpperCase()})`
        );
      }
      onClose();
    } catch (err) {
      if (onExportComplete) {
        onExportComplete(err?.message || 'Failed to export report.', 'error');
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Organization Analytics Report"
      subtitle={`Scope: ${organizationName} • Period: ${dateLabel}`}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary org-rep-btn"
            disabled={exporting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || previewRows.length === 0}
            className="btn-primary org-rep-btn"
          >
            <Download className="w-4 h-4" />
            <span>
              {exporting
                ? 'Generating...'
                : `Export ${previewRows.length} Records`}
            </span>
          </button>
        </>
      }
    >
      <div className="space-y-4 text-left">
        <div>
          <label htmlFor="export-dataset" className="form-label">
            Report Dataset *
          </label>
          <select
            id="export-dataset"
            value={datasetKey}
            onChange={(e) => setDatasetKey(e.target.value)}
            className="input-field cursor-pointer"
          >
            {customExportOverride && (
              <option value={customExportOverride.key}>
                Current Filtered View ({customExportOverride.rows.length} rows)
              </option>
            )}
            <option value="executive">Executive Curriculum Summary</option>
            <option value="learners">Learner Reports Roster</option>
            <option value="courses">Course Performance Report</option>
            <option value="instructors">Instructor Performance Report</option>
            <option value="enrollments">Enrollment Reports Ledger</option>
            <option value="completion">Completion &amp; Certification Outcomes</option>
          </select>
        </div>

        <div>
          <label className="form-label">Supported Export Format *</label>
          <div className="org-rep-export-formats">
            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`org-rep-format-btn ${format === 'csv' ? 'active' : ''}`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>CSV (.csv)</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`org-rep-format-btn ${format === 'json' ? 'active' : ''}`}
            >
              <FileJson className="w-4 h-4" />
              <span>JSON (.json)</span>
            </button>
          </div>
        </div>

        <div className="org-rep-export-note">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Exports respect the active organization scope ({organizationName}), reporting window ({dateLabel}), and any filtered table rows. Excel (.xlsx) and PDF rendering are not bundled in this client build.
          </span>
        </div>
      </div>
    </Modal>
  );
};

export default ExportReportModal;
