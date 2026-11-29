import React, { useState } from 'react';
import { Building2, Save } from 'lucide-react';

export const OrgProfileSection = ({ settings, onSave, onUpdateTenantName }) => {
  const [formData, setFormData] = useState({
    name: settings.name || 'Apex Tech Academy',
    domain: settings.domain || 'apextech.tetravate.io',
    description: settings.description || '',
    contactEmail: settings.contactEmail || 'admin@apextech.edu',
    phone: settings.phone || '+1 (555) 382-9011',
    website: settings.website || 'https://apextech.edu',
    address: settings.address || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    if (onUpdateTenantName) onUpdateTenantName(formData.name);
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <Building2 style={{ width: '20px', height: '20px', color: 'var(--color-primary)' }} />
        <div>
          <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
            Organization Profile
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Institutional identity, operational contacts, and public directory details
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Organization Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="form-label">Tenant Subdomain / URL</label>
            <input
              type="text"
              value={formData.domain}
              onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
              className="input-field font-mono"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Institutional Overview & Description</label>
          <textarea
            rows={2}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="input-field resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="form-label">Contact Email *</label>
            <input
              type="email"
              value={formData.contactEmail}
              onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="form-label">Contact Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="form-label">Official Website</label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Physical Campus / Headquarters Address</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrgProfileSection;
