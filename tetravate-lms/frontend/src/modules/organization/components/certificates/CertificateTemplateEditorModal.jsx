import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { Modal } from '../common/Modal';
import { CertificateRenderCard } from './CertificateRenderCard';
import {
  CERTIFICATE_BACKGROUNDS,
  CERTIFICATE_LAYOUTS,
  CERTIFICATE_TYPOGRAPHIES,
  CERTIFICATE_LOGOS,
} from '../../data/certificateMockData';

const createEmptyTemplate = (orgName) => ({
  name: '',
  certificateTitle: 'Certificate of Completion',
  organizationName: orgName || 'Apex Tech Academy',
  sampleCourseName: 'Distributed Cloud & AI Systems',
  sampleLearnerName: 'Aarav Nair',
  instructorName: 'Dr. Vikram Sethi',
  defaultCompletionDate: new Date().toISOString().split('T')[0],
  idPrefix: 'CRT-AT',
  signatoryName: 'Dr. Vikram Sethi',
  signatoryDesignation: 'Dean of Engineering & Curriculum',
  logoPreset: 'crest',
  logoUrl: '',
  backgroundId: 'cobalt-executive',
  typography: 'Classic Serif',
  layout: 'Classic Centered',
  isActive: true,
});

export const CertificateTemplateEditorModal = ({
  isOpen,
  onClose,
  onSave,
  editingTemplate = null,
  orgName = 'Apex Tech Academy',
}) => {
  const [form, setForm] = useState(() => createEmptyTemplate(orgName));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingTemplate) {
      setForm({ ...createEmptyTemplate(orgName), ...editingTemplate });
    } else {
      setForm(createEmptyTemplate(orgName));
    }
  }, [isOpen, editingTemplate, orgName]);

  const setField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!form.name.trim()) nextErr.name = 'Template name is required.';
    if (!form.certificateTitle.trim()) nextErr.certificateTitle = 'Certificate heading is required.';
    if (!form.signatoryName.trim()) nextErr.signatoryName = 'Authorized signatory is required.';
    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    onSave({
      ...form,
      name: form.name.trim(),
      certificateTitle: form.certificateTitle.trim(),
      organizationName: form.organizationName.trim() || orgName,
      signatoryName: form.signatoryName.trim(),
      signatoryDesignation: form.signatoryDesignation.trim(),
      idPrefix: form.idPrefix.trim() || 'CRT-AT',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTemplate ? `Edit Template: ${editingTemplate.name}` : 'Create Certificate Template'}
      subtitle="Configure design, branding crest, typography, and signature fields with a live certificate preview."
      maxWidth="max-w-5xl"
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
            type="submit"
            form="cert-template-editor-form"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{editingTemplate ? 'Save Template Changes' : 'Create Template'}</span>
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Structured Template Fields */}
        <form id="cert-template-editor-form" onSubmit={handleSubmit} className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Template Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g., Executive Honors Completion"
                className={`input-field ${errors.name ? 'border-red-500' : ''}`}
              />
              {errors.name && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--color-error)' }}>{errors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Certificate Heading / Title *
              </label>
              <input
                type="text"
                value={form.certificateTitle}
                onChange={(e) => setField('certificateTitle', e.target.value)}
                className={`input-field ${errors.certificateTitle ? 'border-red-500' : ''}`}
              />
              {errors.certificateTitle && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--color-error)' }}>{errors.certificateTitle}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Organization Name
              </label>
              <input
                type="text"
                value={form.organizationName}
                onChange={(e) => setField('organizationName', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Certificate ID Prefix
              </label>
              <input
                type="text"
                value={form.idPrefix}
                onChange={(e) => setField('idPrefix', e.target.value)}
                className="input-field font-mono"
              />
            </div>
          </div>

          {/* Design Choices: Background, Layout, Typography, Logo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Background Style
              </label>
              <select
                value={form.backgroundId}
                onChange={(e) => setField('backgroundId', e.target.value)}
                className="input-field cursor-pointer"
              >
                {CERTIFICATE_BACKGROUNDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Certificate Layout
              </label>
              <select
                value={form.layout}
                onChange={(e) => setField('layout', e.target.value)}
                className="input-field cursor-pointer"
              >
                {CERTIFICATE_LAYOUTS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Typography Style
              </label>
              <select
                value={form.typography}
                onChange={(e) => setField('typography', e.target.value)}
                className="input-field cursor-pointer"
              >
                {CERTIFICATE_TYPOGRAPHIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Organization Logo Emblem
              </label>
              <select
                value={form.logoPreset}
                onChange={(e) => setField('logoPreset', e.target.value)}
                className="input-field cursor-pointer"
              >
                {CERTIFICATE_LOGOS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Preview Placeholders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Sample Learner Name
              </label>
              <input
                type="text"
                value={form.sampleLearnerName}
                onChange={(e) => setField('sampleLearnerName', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Sample Course Name
              </label>
              <input
                type="text"
                value={form.sampleCourseName}
                onChange={(e) => setField('sampleCourseName', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Instructor Name
              </label>
              <input
                type="text"
                value={form.instructorName}
                onChange={(e) => setField('instructorName', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Default Completion Date
              </label>
              <input
                type="date"
                value={form.defaultCompletionDate}
                onChange={(e) => setField('defaultCompletionDate', e.target.value)}
                className="input-field font-mono"
              />
            </div>
          </div>

          {/* Signatory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Authorized Signatory *
              </label>
              <input
                type="text"
                value={form.signatoryName}
                onChange={(e) => setField('signatoryName', e.target.value)}
                className={`input-field ${errors.signatoryName ? 'border-red-500' : ''}`}
              />
              {errors.signatoryName && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--color-error)' }}>{errors.signatoryName}</p>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Signatory Designation
              </label>
              <input
                type="text"
                value={form.signatoryDesignation}
                onChange={(e) => setField('signatoryDesignation', e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </form>

        {/* Right: Live Preview */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
              Live Academic Certificate Preview
            </span>
            <span className="text-[11.5px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
              Dynamic Placeholder Preview
            </span>
          </div>
          <CertificateRenderCard certificate={form} />
        </div>
      </div>
    </Modal>
  );
};
