import React, { useState } from 'react';
import { GraduationCap, Save } from 'lucide-react';

export const AcademicSettingsSection = ({ settings, onSave }) => {
  const [academic, setAcademic] = useState({
    passingGrade: settings?.academic?.passingGrade || 70,
    allowSelfEnrollment: settings?.academic?.allowSelfEnrollment ?? true,
    autoIssueCertificates: settings?.academic?.autoIssueCertificates ?? true,
    maxCourseDurationWeeks: settings?.academic?.maxCourseDurationWeeks || 12,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ academic });
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <GraduationCap style={{ width: '20px', height: '20px', color: 'var(--color-primary)' }} />
        <div>
          <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
            Academic Policies & Course Defaults
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Define default passing standards, enrollment workflows, and digital certificate issuing.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Minimum Passing Grade Threshold (%)</label>
            <input
              type="number"
              min={50}
              max={100}
              value={academic.passingGrade}
              onChange={(e) => setAcademic({ ...academic, passingGrade: parseInt(e.target.value, 10) || 70 })}
              className="input-field font-mono"
            />
            <p className="form-help">Learners scoring at or above this percentage qualify for course certificates.</p>
          </div>

          <div>
            <label className="form-label">Max Course Completion Window (Weeks)</label>
            <input
              type="number"
              min={1}
              max={52}
              value={academic.maxCourseDurationWeeks}
              onChange={(e) => setAcademic({ ...academic, maxCourseDurationWeeks: parseInt(e.target.value, 10) || 12 })}
              className="input-field font-mono"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={academic.allowSelfEnrollment}
              onChange={(e) => setAcademic({ ...academic, allowSelfEnrollment: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Enable Learner Course Catalog Self-Enrollment
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                When enabled, learners may submit enrollment requests for published courses.
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={academic.autoIssueCertificates}
              onChange={(e) => setAcademic({ ...academic, autoIssueCertificates: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Automated Digital Certificate Generation
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                Instantly issue verifiable course completion certificates once all modules and labs are passed.
              </span>
            </div>
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Academic Policies</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AcademicSettingsSection;
