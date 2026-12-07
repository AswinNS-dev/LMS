import React, { useState } from 'react';
import { Palette, Check, Sparkles } from 'lucide-react';
import { TENANT_BRAND_PRESETS } from '../../constants/designTokens';

export const OrgBrandingSection = ({
  tenant,
  onSelectPreset,
  onCustomColor,
  onSaveBranding,
}) => {
  const [customHex, setCustomHex] = useState(tenant?.primaryColor || '#2563EB');
  const [academyName, setAcademyName] = useState(tenant?.name || 'Apex Tech Academy');

  const handleApplyPreset = (presetId) => {
    onSelectPreset(presetId);
  };

  const handleApplyCustom = () => {
    onCustomColor(customHex);
    onSaveBranding({ primaryColor: customHex, name: academyName });
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <Palette style={{ width: '20px', height: '20px', color: 'var(--color-primary)' }} />
        <div>
          <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
            White-Label Branding & Palette
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Customize your organization's primary accent, institutional insignia, and tenant identity.
          </p>
        </div>
      </div>

      {/* Preset Tenants Selector */}
      <div className="space-y-2">
        <label className="form-label">Established Tenant Brand Presets</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TENANT_BRAND_PRESETS.map((p) => {
            const isSelected = tenant?.activePresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleApplyPreset(p.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  isSelected ? 'ring-2 ring-blue-500 shadow-md' : 'hover:border-slate-400'
                }`}
                style={{
                  backgroundColor: 'var(--color-bg-subtle)',
                  borderColor: isSelected ? p.primaryColor : 'var(--color-border)',
                }}
              >
                {isSelected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="flex items-center gap-2.5 mb-2">
                  <span
                    className="w-4 h-4 rounded-full border border-white shrink-0 shadow-xs"
                    style={{ backgroundColor: p.primaryColor }}
                  />
                  <span className="font-bold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                    {p.name}
                  </span>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  {p.tagline}
                </p>
                <span className="font-mono text-[10.5px] mt-2 block font-semibold" style={{ color: p.primaryColor }}>
                  {p.primaryColor}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Color Controls */}
      <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
        <h4 className="font-display font-semibold text-[13.5px]" style={{ color: 'var(--color-text-primary)' }}>
          Custom Brand Color Override
        </h4>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="color"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
          />
          <input
            type="text"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            className="input-field font-mono text-[13px] w-32 uppercase"
          />
          <button
            type="button"
            onClick={handleApplyCustom}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Apply Custom Color
          </button>
        </div>
      </div>

      {/* Live Branding Preview */}
      <div className="p-4 rounded-xl border space-y-2.5" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-surface)' }}>
        <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--color-text-muted)' }}>
          <Sparkles style={{ width: '14px', height: '14px', color: 'var(--color-warning)' }} />
          <span>Real-Time Brand Application Preview</span>
        </div>
        <div className="org-branding-preview p-4 rounded-xl border flex items-center justify-between gap-4" style={{ backgroundColor: 'var(--color-bg-canvas)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-[15px] shadow-sm"
              style={{ backgroundColor: tenant?.primaryColor || '#2563EB' }}
            >
              {tenant?.shortCode || 'AT'}
            </div>
            <div>
              <p className="font-display font-bold text-[14.5px]" style={{ color: 'var(--color-text-primary)' }}>
                {tenant?.name || 'Apex Tech Academy'}
              </p>
              <span className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                {tenant?.domain || 'apextech.tetravate.io'}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary h-8 px-3 rounded-lg text-[12px]"
            style={{ backgroundColor: tenant?.primaryColor || '#2563EB' }}
          >
            Sample CTA Button
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrgBrandingSection;
