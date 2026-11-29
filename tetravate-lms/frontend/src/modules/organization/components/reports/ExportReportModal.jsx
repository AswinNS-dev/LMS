import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { exportToCsv } from '../../utils/exportCsv';
import { Download } from 'lucide-react';

export const ExportReportModal = ({
  isOpen,
  onClose,
  users = [],
  courses = [],
  batches = [],
  enrollments = [],
}) => {
  const [reportType, setReportType] = useState('users');
  const [format, setFormat] = useState('csv');

  const handleExport = () => {
    let dataset = [];
    let filename = `tetravate_${reportType}_report_${new Date().toISOString().split('T')[0]}`;

    if (reportType === 'users') {
      dataset = users.map(u => ({
        ID: u.id,
        Name: u.name,
        Email: u.email,
        Role: u.role,
        Department: u.dept,
        Status: u.status,
        RegisteredDate: u.registeredAt,
      }));
    } else if (reportType === 'courses') {
      dataset = courses.map(c => ({
        Code: c.code,
        Title: c.title,
        Category: c.category,
        Instructor: c.instructor,
        Duration: c.duration,
        Enrolled: c.enrolled,
        CompletionPercent: c.completion,
        Status: c.status,
      }));
    } else if (reportType === 'batches') {
      dataset = batches.map(b => ({
        BatchID: b.batchId,
        Name: b.name,
        Course: b.courseCode,
        Instructor: b.instructor,
        Enrolled: b.learnersCount,
        Capacity: b.capacity,
        StartDate: b.startDate,
        EndDate: b.endDate,
        Status: b.status,
      }));
    } else if (reportType === 'enrollments') {
      dataset = enrollments.map(e => ({
        Target: e.target,
        Email: e.email,
        Course: e.course,
        Batch: e.batch,
        EnrolledOn: e.enrolledOn,
        Deadline: e.deadline,
        Progress: `${e.progress}%`,
        Status: e.status,
      }));
    }

    if (format === 'csv') {
      exportToCsv(dataset, filename);
    } else {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dataset, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `${filename}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Organization Analytics Report"
      subtitle="Extract compliance data and learning statistics for external reporting."
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Generate & Download</span>
          </button>
        </>
      }
    >
      <div className="space-y-3.5 text-left">
        <div>
          <label className="form-label">Report Dataset Scope *</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="input-field cursor-pointer font-medium"
          >
            <option value="users">Organization Users Roster</option>
            <option value="courses">Course Catalog & Performance Metrics</option>
            <option value="batches">Cohort Batches & Seat Utilization</option>
            <option value="enrollments">Active Learner Enrollments & Completion Status</option>
          </select>
        </div>

        <div>
          <label className="form-label">Export Format *</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`p-3 rounded-xl border text-center font-medium text-[13px] transition-colors cursor-pointer ${
                format === 'csv' ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold' : 'border-[var(--color-border)]'
              }`}
            >
              CSV Spreadsheet (.csv)
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`p-3 rounded-xl border text-center font-medium text-[13px] transition-colors cursor-pointer ${
                format === 'json' ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold' : 'border-[var(--color-border)]'
              }`}
            >
              JSON Data Package (.json)
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ExportReportModal;
