import React, { useEffect, useState, useCallback } from 'react';
import { Mail, Building2, Shield, Calendar, Edit2, AlertCircle, RefreshCw } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { ProfileFormModal } from '../components/analytics/ProfileFormModal';

export function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getProfile();
    if (res.success && res.data?.profile) {
      setProfile(res.data.profile);
    } else {
      setError(res.message || 'Failed to load profile');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) return <div className="inst-card" style={{ height: '200px', opacity: 0.65 }} />;

  if (error || !profile) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <p style={{ marginBottom: '1rem' }}>{error}</p>
        <button type="button" className="inst-btn-primary" onClick={loadProfile}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }

  const initials = `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase() || 'I';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="inst-avatar" style={{ width: '56px', height: '56px', fontSize: '18px' }}>{initials}</div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700 }}>
              {profile.firstName} {profile.lastName}
            </h2>
            <span className="inst-mono-id">{profile.id}</span>
          </div>
        </div>
        <button type="button" className="inst-btn-primary" onClick={() => setEditOpen(true)}>
          <Edit2 size={14} /> Edit Profile
        </button>
      </div>

      <div className="inst-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Mail size={13} /> Email</div>
          <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{profile.email}</div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Building2 size={13} /> Organization</div>
          <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{profile.organizationName}</div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Shield size={13} /> Role</div>
          <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{profile.role}</div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Calendar size={13} /> Account Created</div>
          <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{new Date(profile.createdAt).toLocaleDateString()}</div>
        </div>
      </div>

      {editOpen && (
        <ProfileFormModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.updateProfile(payload);
            if (res.success) loadProfile();
            return res;
          }}
        />
      )}
    </div>
  );
}
