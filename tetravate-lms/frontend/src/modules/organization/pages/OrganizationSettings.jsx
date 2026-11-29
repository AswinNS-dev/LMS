import React, { useState } from 'react';
import { OrgProfileSection } from '../components/settings/OrgProfileSection';
import { OrgBrandingSection } from '../components/settings/OrgBrandingSection';
import { AcademicSettingsSection } from '../components/settings/AcademicSettingsSection';
import { NotificationSettingsSection } from '../components/settings/NotificationSettingsSection';
import { SecuritySettingsSection } from '../components/settings/SecuritySettingsSection';
import { Building2, Palette, GraduationCap, Bell, ShieldCheck } from 'lucide-react';

export const OrganizationSettings = ({
  data,
  tenantState,
}) => {
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'branding' | 'academic' | 'notifications' | 'security'

  const tabs = [
    { id: 'profile', label: 'Organization Profile', icon: Building2 },
    { id: 'branding', label: 'White-Label Branding', icon: Palette },
    { id: 'academic', label: 'Academic Policies', icon: GraduationCap },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security & Access', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 text-left">
      <div>
        <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
          Organization Settings &amp; Configuration
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
          Manage your institutional identity, custom white-label branding, academic criteria, and access controls.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b overflow-x-auto custom-scroll pb-px" style={{ borderColor: 'var(--color-border)' }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 py-2.5 px-3.5 rounded-t-xl font-medium text-[13px] border-b-2 whitespace-nowrap transition-colors cursor-pointer"
              style={{
                borderColor: isActive ? 'var(--color-primary)' : 'transparent',
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
                backgroundColor: isActive ? 'var(--color-bg-surface)' : 'transparent',
                fontWeight: isActive ? 600 : 500,
              }}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Section */}
      <div>
        {activeTab === 'profile' && (
          <OrgProfileSection
            settings={data.orgSettings}
            onSave={data.updateOrgSettings}
            onUpdateTenantName={(name) => tenantState.updateTenantInfo({ name })}
          />
        )}

        {activeTab === 'branding' && (
          <OrgBrandingSection
            tenant={tenantState.tenant}
            onSelectPreset={tenantState.applyBrandPreset}
            onCustomColor={tenantState.setCustomPrimaryColor}
            onSaveBranding={(b) => data.updateOrgSettings({ branding: b })}
          />
        )}

        {activeTab === 'academic' && (
          <AcademicSettingsSection
            settings={data.orgSettings}
            onSave={data.updateOrgSettings}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationSettingsSection
            settings={data.orgSettings}
            onSave={data.updateOrgSettings}
          />
        )}

        {activeTab === 'security' && (
          <SecuritySettingsSection
            settings={data.orgSettings}
            onSave={data.updateOrgSettings}
          />
        )}
      </div>
    </div>
  );
};

export default OrganizationSettings;
