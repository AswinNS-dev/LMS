import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { COURSE_CATEGORIES, DIFFICULTY_LEVELS, COURSE_DURATIONS, VISIBILITY_OPTIONS } from '../../constants/organizationConstants';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';

const STEPS = [
  { step: 1, title: 'Basic Info' },
  { step: 2, title: 'Category & Details' },
  { step: 3, title: 'Instructor' },
  { step: 4, title: 'Content Outline' },
  { step: 5, title: 'Review & Publish' },
];

export const CourseCreationWizard = ({
  isOpen,
  onClose,
  onCreate,
  instructors = [],
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    code: '',
    category: 'Cloud & AI',
    description: '',
    difficulty: 'Intermediate',
    duration: '6 Weeks',
    visibility: 'Org-Wide',
    prereq: 'None',
    instructor: instructors[0]?.name || 'Dr. Vikram Sethi',
    modulesCount: 4,
    status: 'Published',
  });
  const [errors, setErrors] = useState({});

  const validateStep = (step) => {
    const errs = {};
    if (step === 1) {
      if (!formData.title.trim()) errs.title = 'Course title is required';
      if (!formData.code.trim()) errs.code = 'Course code is required';
    } else if (step === 2) {
      if (!formData.description.trim()) errs.description = 'Description is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(5, prev + 1));
    }
  };

  const handlePrev = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
  };

  const handleFinish = (publishNow = true) => {
    onCreate({
      ...formData,
      status: publishNow ? 'Published' : 'Draft',
    });
    onClose();
    // Reset wizard
    setCurrentStep(1);
    setFormData({
      title: '',
      code: '',
      category: 'Cloud & AI',
      description: '',
      difficulty: 'Intermediate',
      duration: '6 Weeks',
      visibility: 'Org-Wide',
      prereq: 'None',
      instructor: instructors[0]?.name || 'Dr. Vikram Sethi',
      modulesCount: 4,
      status: 'Published',
    });
    setErrors({});
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Organization Course"
      subtitle={`Step ${currentStep} of 5: ${STEPS[currentStep - 1].title}`}
      maxWidth="max-w-xl"
      footer={
        <div className="w-full flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 1}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] disabled:opacity-40 cursor-pointer flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2">
            {currentStep === 5 ? (
              <>
                <button
                  type="button"
                  onClick={() => handleFinish(false)}
                  className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleFinish(true)}
                  className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
                >
                  Publish Course
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* Step Progress Tracker */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          {STEPS.map((s) => {
            const isCompleted = currentStep > s.step;
            const isCurrent = currentStep === s.step;

            return (
              <div key={s.step} className="flex flex-col items-center">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-bold"
                  style={{
                    backgroundColor: isCompleted
                      ? 'var(--color-success)'
                      : isCurrent
                      ? 'var(--color-primary)'
                      : 'var(--color-bg-subtle)',
                    color: isCompleted || isCurrent ? '#FFFFFF' : 'var(--color-text-muted)',
                    border: `1px solid ${isCompleted || isCurrent ? 'transparent' : 'var(--color-border)'}`,
                  }}
                >
                  {isCompleted ? <Check style={{ width: '13px', height: '13px', color: '#FFFFFF' }} /> : s.step}
                </span>
                <span className="hidden sm:block text-[10.5px] font-medium mt-1" style={{ color: isCurrent ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${(currentStep / 5) * 100}%`, backgroundColor: 'var(--color-primary)' }}
          />
        </div>
      </div>

      {/* Step Contents */}
      <div className="space-y-3.5 text-left py-1">
        {currentStep === 1 && (
          <>
            <div>
              <label className="form-label">Course Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Distributed Consensus & Cloud Storage Systems"
                className="input-field"
              />
              {errors.title && <span className="text-[11px] text-red-500 mt-1 block">{errors.title}</span>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Course Code *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. CS-450"
                  className="input-field font-mono"
                />
                {errors.code && <span className="text-[11px] text-red-500 mt-1 block">{errors.code}</span>}
              </div>

              <div>
                <label className="form-label">Difficulty Level</label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="input-field cursor-pointer"
                >
                  {DIFFICULTY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}

        {currentStep === 2 && (
          <>
            <div>
              <label className="form-label">Course Description *</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Provide a detailed learning syllabus and expected outcomes..."
                className="input-field resize-none"
              />
              {errors.description && <span className="text-[11px] text-red-500 mt-1 block">{errors.description}</span>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Academic Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="input-field cursor-pointer"
                >
                  {COURSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Duration</label>
                <select
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="input-field cursor-pointer"
                >
                  {COURSE_DURATIONS.map((dur) => (
                    <option key={dur} value={dur}>{dur}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Prerequisites</label>
              <input
                type="text"
                value={formData.prereq}
                onChange={(e) => setFormData({ ...formData, prereq: e.target.value })}
                placeholder="e.g. CS-201 or equivalent basic knowledge"
                className="input-field"
              />
            </div>
          </>
        )}

        {currentStep === 3 && (
          <>
            <div>
              <label className="form-label">Assigned Lead Instructor</label>
              <select
                value={formData.instructor}
                onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                className="input-field cursor-pointer font-medium"
              >
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.name}>
                    {inst.name} ({inst.spec}) — Workload: {inst.workload}%
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Catalog Visibility</label>
              <select
                value={formData.visibility}
                onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                className="input-field cursor-pointer"
              >
                {VISIBILITY_OPTIONS.map((vis) => (
                  <option key={vis} value={vis}>{vis}</option>
                ))}
              </select>
            </div>
          </>
        )}

        {currentStep === 4 && (
          <>
            <div>
              <label className="form-label">Estimated Curriculum Modules</label>
              <input
                type="number"
                min={1}
                max={20}
                value={formData.modulesCount}
                onChange={(e) => setFormData({ ...formData, modulesCount: parseInt(e.target.value, 10) || 1 })}
                className="input-field font-mono"
              />
              <p className="form-help">
                Curriculum lessons and SCORM packages can be uploaded after saving.
              </p>
            </div>

            <div className="p-3 rounded-xl border text-[12px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
              <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                Course Structure Ready:
              </p>
              <p style={{ color: 'var(--color-text-muted)' }}>
                Default module slots will be pre-created. Instructors can attach video lectures, lab sandboxes, and PDF decks.
              </p>
            </div>
          </>
        )}

        {currentStep === 5 && (
          <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded pill-primary">
                  {formData.code}
                </span>
                <h4 className="font-display font-bold text-[16px] mt-1" style={{ color: 'var(--color-text-primary)' }}>
                  {formData.title}
                </h4>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-success">
                Ready to Publish
              </span>
            </div>

            <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              {formData.description || 'No description provided.'}
            </p>

            <div className="grid grid-cols-2 gap-2 text-[12px] pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Lead Faculty:</span>
                <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{formData.instructor}</p>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Category:</span>
                <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{formData.category}</p>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Duration:</span>
                <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{formData.duration} ({formData.difficulty})</p>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Visibility:</span>
                <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{formData.visibility}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CourseCreationWizard;
