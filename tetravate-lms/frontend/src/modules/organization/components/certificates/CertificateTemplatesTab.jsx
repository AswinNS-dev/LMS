import React from 'react';
import {
  Eye,
  Edit3,
  Copy,
  Power,
  Trash2,
  Plus,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { CertificateRenderCard } from './CertificateRenderCard';

export const CertificateTemplatesTab = ({
  templates,
  templateUsageMap,
  onCreateTemplate,
  onEditTemplate,
  onPreviewTemplate,
  onDuplicateTemplate,
  onToggleActive,
  onRequestDelete,
}) => {
  if (templates.length === 0) {
    return (
      <div className="org-card">
        <EmptyState
          iconName="Award"
          title="No certificate templates yet"
          description="Design reusable academic certificate templates with your organization logo, signatories, and layout style."
          actionText="Create Certificate Template"
          onAction={onCreateTemplate}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {templates.map((tpl) => {
          const usedCount = templateUsageMap[tpl.id] || 0;
          return (
            <div key={tpl.id} className="org-card cert-template-card">
              {/* Compact Visual Thumbnail */}
              <div className="cert-template-thumb" onClick={() => onPreviewTemplate(tpl)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onPreviewTemplate(tpl); }}>
                <CertificateRenderCard certificate={tpl} compact />
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                      {tpl.name}
                    </h3>
                    <StatusBadge status={tpl.isActive ? 'Active' : 'Inactive'} size="sm" />
                  </div>
                  <p className="text-[12px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    {tpl.certificateTitle} • {tpl.layout}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] mt-2" style={{ color: 'var(--color-text-muted)' }}>
                    <span className="font-mono">Prefix: {tpl.idPrefix || 'CRT-AT'}</span>
                    <span>•</span>
                    <span>Used in {usedCount} {usedCount === 1 ? 'certificate' : 'certificates'}</span>
                  </div>
                </div>

                {/* Action Strip */}
                <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
                  <button
                    type="button"
                    onClick={() => onPreviewTemplate(tpl)}
                    className="btn-secondary h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditTemplate(tpl)}
                    className="btn-secondary h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateTemplate(tpl)}
                    className="btn-secondary h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-1"
                    title="Duplicate template"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleActive(tpl)}
                    className={`${tpl.isActive ? 'btn-warning-outline' : 'btn-primary'} h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-1 ml-auto`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{tpl.isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestDelete(tpl)}
                    disabled={usedCount > 0}
                    title={
                      usedCount > 0
                        ? `In use by ${usedCount} issued certificate(s)`
                        : 'Delete unused template'
                    }
                    className="btn-danger-outline h-8 px-2 rounded-lg text-[12px] flex items-center disabled:opacity-35 disabled:cursor-not-allowed"
                    aria-label={`Delete ${tpl.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Quick Create Card */}
        <button
          type="button"
          onClick={onCreateTemplate}
          className="cert-new-template-slot"
        >
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
            <Plus className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-[14.5px]" style={{ color: 'var(--color-text-primary)' }}>
            Create New Template
          </div>
          <span className="text-[12px] max-w-[220px]" style={{ color: 'var(--color-text-muted)' }}>
            Customize heading, layout, logo crest, typography, and authorized signatory.
          </span>
        </button>
      </div>
    </div>
  );
};
