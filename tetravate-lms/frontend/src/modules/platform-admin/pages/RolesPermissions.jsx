import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Save, Users } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const PERMISSION_CATEGORIES = [
  { key: 'organizations', label: 'Organization Management', actions: ['view', 'create', 'edit', 'status', 'delete', 'view_own', 'edit_own'] },
  { key: 'users', label: 'User Management', actions: ['view', 'create', 'edit', 'status', 'reset_password', 'view_own', 'create_own', 'edit_own', 'profile_own'] },
  { key: 'courses', label: 'Course Oversight', actions: ['view', 'flag', 'archive', 'view_own', 'create_own', 'edit_own', 'view_assigned', 'view_enrolled'] },
  { key: 'subscriptions', label: 'Subscription Management', actions: ['view', 'assign', 'modify', 'plans', 'view_own'] },
  { key: 'analytics', label: 'Analytics', actions: ['view', 'export', 'view_own', 'view_assigned', 'view_own_progress'] },
  { key: 'reports', label: 'Reports', actions: ['view', 'generate', 'export', 'view_own', 'view_assigned'] },
  { key: 'notifications', label: 'Notifications', actions: ['view', 'announce', 'manage', 'view_own', 'announce_own'] },
  { key: 'settings', label: 'Platform Settings', actions: ['view', 'edit', 'view_own', 'edit_own', 'profile_own'] },
  { key: 'auditLogs', label: 'Audit Logs', actions: ['view', 'export'] },
];

export function RolesPermissions({ showToast }) {
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [draftPerms, setDraftPerms] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadRoles = async () => {
    setLoading(true);
    const res = await platformAdminApi.getRoles();
    if (res.success) {
      const items = res.data?.items || [];
      setRoles(items);
      if (items.length) {
        const current = selectedRole ? items.find((r) => r.role === selectedRole.role) || items[0] : items[0];
        setSelectedRole(current);
        setDraftPerms(JSON.parse(JSON.stringify(current.permissions || {})));
      }
    } else {
      showToast(res.message || 'Failed to load roles', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const handleSelectRole = (r) => {
    setSelectedRole(r);
    setDraftPerms(JSON.parse(JSON.stringify(r.permissions || {})));
  };

  const toggleAction = (catKey, action) => {
    if (selectedRole?.role === 'PLATFORM_ADMIN') return;
    setDraftPerms((prev) => {
      const current = prev[catKey] || [];
      const exists = current.includes(action);
      return {
        ...prev,
        [catKey]: exists ? current.filter((a) => a !== action) : [...current, action],
      };
    });
  };

  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    const res = await platformAdminApi.updateRolePermissions(selectedRole.role, draftPerms);
    setSaving(false);
    setConfirmOpen(false);
    if (res.success) {
      showToast(`Updated permissions for ${selectedRole.name}`, 'success');
      loadRoles();
    } else {
      showToast(res.message || 'Failed to update permissions', 'error');
    }
  };

  if (loading) {
    return <div className="pa-skeleton" style={{ height: 320 }} />;
  }

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Roles & Permissions</h1>
          <p className="pa-page-subtitle">
            Review role-based access control boundaries and manage permission matrices across TETRAVATE LMS.
          </p>
        </div>
      </div>

      {/* Role Directory */}
      <div className="pa-kpi-grid-4">
        {roles.map((r) => {
          const isSelected = selectedRole?.role === r.role;
          return (
            <button
              key={r.role}
              type="button"
              onClick={() => handleSelectRole(r)}
              className="pa-kpi-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: isSelected ? 'var(--pa-primary)' : undefined,
                background: isSelected ? 'var(--pa-primary-soft)' : undefined,
              }}
            >
              <div className="pa-kpi-top">
                <StatusBadge value={r.role} />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--pa-text-muted)' }}>
                  <Users size={13} /> {r.userCount}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--pa-text-primary)' }}>{r.name}</div>
              <div style={{ fontSize: 12, color: 'var(--pa-text-muted)', lineHeight: 1.4 }}>{r.description}</div>
            </button>
          );
        })}
      </div>

      {/* Permission Matrix */}
      {selectedRole && (
        <div className="pa-card">
          <div className="pa-card-header">
            <div>
              <h3 className="pa-section-title">Permission Matrix — {selectedRole.name}</h3>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
                {selectedRole.role === 'PLATFORM_ADMIN'
                  ? 'Platform Administrator permissions are locked to prevent accidental global lockout.'
                  : 'Toggle capabilities per module and save to apply.'}
              </p>
            </div>
            {selectedRole.role === 'PLATFORM_ADMIN' ? (
              <span className="pa-badge pa-badge-neutral"><Lock size={12} /> Protected Global Role</span>
            ) : (
              <button type="button" className="pa-btn pa-btn-primary" onClick={() => setConfirmOpen(true)}>
                <Save size={15} /> Save Permissions
              </button>
            )}
          </div>

          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr>
                  <th>Module / Category</th>
                  <th>Assigned Permissions</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSION_CATEGORIES.map((cat) => {
                  const activeList = draftPerms[cat.key] || [];
                  return (
                    <tr key={cat.key}>
                      <td style={{ fontWeight: 600, color: 'var(--pa-text-primary)', width: 240 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <ShieldCheck size={15} style={{ color: 'var(--pa-primary)' }} />
                          {cat.label}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {cat.actions.map((act) => {
                            const checked = activeList.includes(act);
                            return (
                              <label
                                key={act}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  padding: '4px 10px',
                                  borderRadius: 8,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: selectedRole.role === 'PLATFORM_ADMIN' ? 'not-allowed' : 'pointer',
                                  background: checked ? 'var(--pa-primary-soft)' : 'var(--pa-subtle)',
                                  color: checked ? 'var(--pa-primary)' : 'var(--pa-text-muted)',
                                  border: `1px solid ${checked ? 'var(--pa-primary)' : 'var(--pa-border)'}`,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={selectedRole.role === 'PLATFORM_ADMIN'}
                                  onChange={() => toggleAction(cat.key, act)}
                                />
                                <span>{act.replace(/_/g, ' ')}</span>
                              </label>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Permission Update"
        message={`Save updated permission matrix for ${selectedRole?.name}?`}
        confirmLabel="Save Permissions"
        variant="primary"
        loading={saving}
        onConfirm={handleSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
