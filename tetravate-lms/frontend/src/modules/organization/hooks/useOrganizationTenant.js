import { useState, useEffect } from 'react';
import { TENANT_BRAND_PRESETS } from '../constants/designTokens';

export function useOrganizationTenant(initialSettings) {
  const [tenant, setTenant] = useState({
    name: initialSettings?.name || 'Apex Tech Academy',
    shortCode: initialSettings?.shortCode || 'AT',
    domain: initialSettings?.domain || 'apextech.tetravate.io',
    primaryColor: initialSettings?.branding?.primaryColor || '#2563EB',
    activePresetId: 'apex',
  });

  const applyBrandPreset = (presetId) => {
    const preset = TENANT_BRAND_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    setTenant({
      name: preset.name,
      shortCode: preset.shortCode,
      domain: preset.domain,
      primaryColor: preset.primaryColor,
      activePresetId: preset.id,
    });
  };

  const setCustomPrimaryColor = (color) => {
    setTenant(prev => ({
      ...prev,
      primaryColor: color,
      activePresetId: 'custom',
    }));
  };

  const updateTenantInfo = (info) => {
    setTenant(prev => ({
      ...prev,
      ...info,
    }));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', tenant.primaryColor);
  }, [tenant.primaryColor]);

  return {
    tenant,
    presets: TENANT_BRAND_PRESETS,
    applyBrandPreset,
    setCustomPrimaryColor,
    updateTenantInfo,
  };
}
